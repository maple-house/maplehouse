"use server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/drizzle/config";
import { UserTable } from "@/lib/drizzle/schema";
import { validation_wrapper } from "@/utils/wrappers/validation_wrapper";
import {
  LoginEmailValidationSchema,
  LoginOTPValidationSchema,
  TypeLoginEmailValidationSchema,
  TypeLoginOTPValidationSchema,
} from "../validation/login";
import { AppError } from "@/utils/error/AppError";
import { deleteSessionCookie, getSessionCookie, setSessionCookie } from "@/lib/auth/cookies"
import {
  createSession,
  invalidateSession,
  readSessionByToken,
  updateSession,
} from "@/lib/auth/session";
import { createOTP, verifyOTP } from "@/lib/auth/otp";
import { revalidatePath } from "next/cache";
import { otp_mail } from "@/lib/mail/otp_mail"
import { after } from 'next/server';
import { verifyPassword } from "@/lib/auth/password";
import { getClientDevice, getClientIp, getClientLocation } from "@/lib/auth/cleint";
import {PASS_LOCK_EXPIRY_SEC, PASS_LOCK_PREFIX, PASS_EMAIL_PREFIX, PASS_EMAIL_ATTEMPTS, PASS_EMAIL_EXPIRY_SEC, PASS_PREFIX, PASS_META_EXPIRY_SEC, PASS_MAX_ATTEMPTS, PASS_FINAL_LOCKDOWN_DURATION_SEC, PASS_FREE_ATTEMPTS, PASS_BACKOFF_STEPS_SEC, PASS_BACKOFF_EXP, DUMMY_HASH} from "@/constants/constants";
import { redis } from "@/lib/redis/config";
import { lockdown_mail } from "@/lib/mail/lockdown_mail";
import { assertExec } from "@/lib/redis/utils";
import { verifyTurnstile } from "@/lib/auth/captcha";

export async function LoginEmailAction(formState: TypeLoginEmailValidationSchema) {

  let lock_key : string | null =  null //Initiate lock key

  try {

    /* ---- Verify the session of the user.
            If the user is already logged in or is in otp login stage reject the request made.
    */

    //Get the session cookie
    const session_token = await getSessionCookie(); // Get cookies

    //Check if the cookie exists
    if (session_token !== null) {

      //Cookie exists

      //Check if the session exists
      const session_info = await readSessionByToken(session_token);

      //Check if the session exists
      if (session_info !== null) {
        //Session exists
        throw new AppError("Invalid Request", true);
      }
    }

    /* ---- Get Data from the request body and ensure it correct via a zod schema. 
            Also get client ip, device and general location.
    */

    //Validate by zod and provide clean data 
    const {email, password, turnstileToken} = validation_wrapper(LoginEmailValidationSchema,formState);

    //Get requests ip address.
    //If the ip doesn't exist throws an error
    const ip_address = await getClientIp();

    //Get requests device.
    //If the device is not available gives out "Unknown Device"
    const device = await getClientDevice();

    //Get requests location.
    //If the location is not available gives out "Unknown Location"
    const location = await getClientLocation();  

    /* ---- Validate CAPTCHA 
            Call the Turnstile API and verify the token provided by the frontend
    */

    //Call and verify the turnstile api
    const captcha_result = await verifyTurnstile(turnstileToken,ip_address);

    //Invalidate request if the CAPTCHA is invalid
    if(!captcha_result) {
      throw new AppError("Verification failed",true); //Throws Error
    }


    /* ---- Apply lock to email + ip pair
            This ensures that as long as the lock is active in redis no other request from the same
            email + ip pair can be accepted.
            This ensures sequential processing of the requests rather than parallel execution.

            Working : 
            A key is created for a email + ip pair and stored in redis.
            After completion of the request the key is deleted.
            If another request arrives and sees the key active it is dropped immediately.
    */

    const temp_lock_key = `${PASS_LOCK_PREFIX}:${email}:${ip_address}`; //Key which identifies the lock
    
    //Set lock in redis.
    //NX is special argument that returns "OK" if the key was not present and sets the key
    //NX returns null if the key is already present
    const lock_info = await redis.set(temp_lock_key,"1","EX",PASS_LOCK_EXPIRY_SEC,"NX");

    //If the lock_info is null then key is present which means another login request from the same ip is ongoing
    if(lock_info === null) {
      throw new AppError("Unable to process request",true); //Throws Error
    }

    //Assign temp_lock_key to global lock_key
    //Note : if the lock key is used directly then a rejected request can delete the lock for an ongoing one
    lock_key = temp_lock_key;

    /* ---- Check the attempts made to login for this email.
            If the attempts exceed a certain threshold then freeze this email for a certain time.

            Working : 
            There exists a key in redis for this email.
            The value of this key is a counter that sees how many login request are made to this email.
            If the requests exceed a certain threshold respond with an error for certain period of time.
    */

    const email_key = `${PASS_EMAIL_PREFIX}:${email}`; //Key which identifies the email counter

    //If the key exists then incr increments it by 1
    //If the key doesn't exists incr creates a new key and sets its value to 1
    const email_attempt = await redis.incr(email_key);

    //Set expiry for this key on the first attempt.
    //Note : Didn't use multi for transaction as the response object get too complicated.
    if(email_attempt === 1) {
      await redis.expire(email_key,PASS_EMAIL_EXPIRY_SEC);
    }

    //If the attempts exceed the threshold then respond with as error
    if(email_attempt > PASS_EMAIL_ATTEMPTS) {

      //Only warn if the attempts made are within threshold to threshold + 5 to avoid unnecessary logging
      if(email_attempt < PASS_EMAIL_ATTEMPTS + 5) {
        console.warn(`Account email ${email} has surpassed the email lock limit`);
      }

      throw new AppError("Unable to process request", true); //Throws Error
    }

    /* ---- Check the attempts made from a certain email + ip pair.
            Start exponential backoff after a certain number of attempts (Threshold 1 : T1) are made.
            Cap this backoff to a large duration after a greater certain number of attempts (Threshold 2 : T2) are made.
            When attempts reach T2 attempts notify the account holder of the suspicious activity.  
            
            Working :
            The pass_key contains email + ip.
            The pass_key stores attempts made by the email + ip and the timestamp for the next allowed attempt
            If the attempts exceed T1 a capped exponential backoff start which increases the duration between consecutive attempts
            exponentially.
            If the attempts equal T2 a flat lockdown is added and if the email is registered with us a mail is sent to the user.
            If new requests still flood in after the lockdown they will be rejected.  
            After T2 lockdown ends the key vanishes and the account is free to make new requests
    */

    const pass_key = `${PASS_PREFIX}:${email}:${ip_address}`; //Key which identifies the unique email + ip pair

    const now = (new Date()).getTime(); //Get current time stamp

    //The value type for the key
    //attempts is the attempts made to login
    //next_attempt is the timestamp for the next time the user is allowed to login
    //Any login attempts before the next_attempt are rejected
    type PASS_META = {
      attempts : string;
      next_attempt : string;
    }

    //Get the value of the key
    const pass_meta = await redis.hgetall(pass_key) as PASS_META;

    //Turn the attempts to integer or if it doesn't exist initiate it to 0
    const attempts = parseInt(pass_meta.attempts ?? "0",10);

    //Turn the next_attempt to integer or if it doesn't exist initiate it to current time
    const next_attempt = parseInt(pass_meta.next_attempt ?? `${now}`,10);

    //Check if the attempts and next_attempt are valid integers 
    if(Number.isNaN(attempts) || !Number.isFinite(attempts) || Number.isNaN(next_attempt) || !Number.isFinite(next_attempt) || attempts < 0 || next_attempt < 0) {
      throw new AppError(`Malformed Pass Meta Data ${email}:${ip_address}`, false); //Throws Error
    }


    //If the attempt is made before the next_attempt
    if(next_attempt > now) {

      //Give the lockdown period in error
      throw new AppError(`Account under lockdown till ${new Date(next_attempt).toLocaleString("en-IN", {timeZone: "Asia/Kolkata"})}`, true);

    }

    //If the attempts match the max allowed attempts exactly
    if(attempts === PASS_MAX_ATTEMPTS) {

      //Log the warning 
      console.warn(`Password threshold reached ${email}:${ip_address}`);

      //Update the attempts counter and next_attempt set the expiry at the next_attempt duration so that can can expire at the same time the lockdown ends
      const info = await redis.multi().hincrby(pass_key,"attempts",1).hset(pass_key,"next_attempt",now + PASS_FINAL_LOCKDOWN_DURATION_SEC * 1000).expire(pass_key,PASS_FINAL_LOCKDOWN_DURATION_SEC).exec();

      //Error produced by failed exec
      assertExec(info);

      //Check if the email exists in the db
      const user = await db.select().from(UserTable).where(eq(UserTable.email,email));

      //User exists within db
      if(user.length > 0) {

        const name = `${user[0].first_name} ${user[0].last_name}`;

        //Send Lockdown Mail if the user exists within db
        after(async () => {
          try {
            await lockdown_mail(email,name,new Date(now),`${location.country} | ${location.region} | ${location.city}`,`${device.browser} | ${device.deviceType} | ${device.os}`,ip_address)
          } catch (error : any) {
            console.error(`Couldn't send password lockdown mail : ${error.message}`);
          }
        });

      }

      //Give the lockdown period in error
      throw new AppError(`Account under lockdown till ${new Date(now + PASS_FINAL_LOCKDOWN_DURATION_SEC * 1000).toLocaleString("en-IN", {timeZone: "Asia/Kolkata"})}`,true);
    }

    if(attempts > PASS_MAX_ATTEMPTS) {

      //Give the lockdown period in error
      throw new AppError(`Account under lockdown till ${new Date(next_attempt).toLocaleString("en-IN", {timeZone: "Asia/Kolkata"})}`, true);
    }

    /* ---- The user has attempts and is not in lockdown ---- */

    //The new next_attempt time if the request fails
    const new_next_attempt = attempts + 1 >= PASS_FREE_ATTEMPTS ? now + Math.min(((PASS_BACKOFF_EXP) ** (attempts - PASS_FREE_ATTEMPTS + 1)) * PASS_BACKOFF_STEPS_SEC * 1000,PASS_FINAL_LOCKDOWN_DURATION_SEC * 1000) : now

    //Increment the attempts by one and next attempt to new next attempt and reset the expiry timer
    const info = await redis.multi().hincrby(pass_key,"attempts",1).hset(pass_key,"next_attempt",new_next_attempt).expire(pass_key,PASS_META_EXPIRY_SEC).exec();

    //Error produced by failed exec
    assertExec(info)

    //Check if the email exists in the db
    const user = await db.select().from(UserTable).where(eq(UserTable.email,email));

    //User doesn't exist in db
    if(user.length === 0) {

      //Still match a dummy hash so timing attacks can't figure out if the email exists or not
      await verifyPassword(DUMMY_HASH,password);

      throw new AppError("Invalid email or password",true); //Throws Error
    }

    //Verify the user password
    const result = await verifyPassword(user[0].hash,password);

    //Passwords Match
    if(result) {
      //Delete the keys for email and email + ip pair
      await redis.del(pass_key,email_key);
      
      //Generate OTP
      const { otp } = await createOTP(user[0].email);

      //Send OTP
      if(process.env.NODE_ENV === "production") {
        //The environment is production
        after(async () => {
          try {
            //Send OTP Mail
            await otp_mail(user[0].email,otp,`${user[0].first_name} ${user[0].last_name}`);
          } catch (error : any) {
            //If error is sent Log it without interrupting the function 
            console.error(`LoginResendOTPAction : ${error.message}`);
          }
        });
      }else {
        //Development env log the otp
        console.log(otp);
      } 

      //Create Partial Session
      const { token } = await createSession({
        user_id: user[0].id,
        user_type: user[0].role,
        auth_state: "otp",
        expiry_time: 12 * 60 * 60 * 1000, //12 Hours
      });

      //Send Cookie
      await setSessionCookie(
        token,
        new Date(new Date().getTime() + 12 * 60 * 60 * 1000), //12 Hours
      );

      //User has cleared this stage
      return {
        message: "Success",
      };

    }

    throw new AppError("Invalid email or password",true);

  }catch(error : any) {

    if (
      typeof error.isOperational === "undefined" ||
      error.isOperational === false
    ) {
      console.error(`LoginEmailAction : ${error.message}`,error);
      return { error: "Server Error" };
    } else {
      return {
        error: error.message ? (error.message as string) : "Server Error",
      };
    }

  }finally {
    revalidatePath("/login")
    if(lock_key !== null){
      try { await redis.del(lock_key); } catch (e) { console.error("Email lock release failed", e) }
    }
  }
}

export async function LoginOTPAction(formState: TypeLoginOTPValidationSchema) {
  try {
    //Validate Session //

    const session_token = await getSessionCookie(); // Get cookies


    if (session_token === null) {
      throw new AppError("Enter email first", true);
    }

    const session_info = await readSessionByToken(session_token);

    if (session_info === null) {
      throw new AppError("Enter email first", true);
    }

    if (session_info.auth_state === "complete") {
      throw new AppError("User already logged in", true);
    }

    //Validation
    const { otp } = validation_wrapper(LoginOTPValidationSchema, formState);

    const user = await db
      .select()
      .from(UserTable)
      .where(eq(UserTable.id, session_info.user_id));

    if (user.length === 0) {
      throw new AppError("User not found", true);
    }

    //More than 1 user exists for same id
    if (user.length >= 2) {
      throw new AppError(`User id conflict : ${session_info.user_id}`, false);
    }

    const ip_address = await getClientIp();

    const {country, city, region} = await getClientLocation();

    const {browser, deviceType, os} = await getClientDevice();

    await verifyOTP(user[0].id, user[0].role,otp, user[0].email,`${user[0].first_name} ${user[0].last_name}`,`${country}, ${region}, ${city}`,`${deviceType} | ${os} | ${browser}`,ip_address);

    await updateSession(session_token, {
      auth_state: "complete",
    });

    return {
      message: "Success",
      role : user[0].role
    };
  } catch (error: any) {
    if (
      typeof error.isOperational === "undefined" ||
      error.isOperational === false
    ) {
      console.error(`LoginOTPAction : ${error.message}`);
      return { error: "Server Error" };
    } else {
      return {
        error: error.message ? (error.message as string) : "Server Error",
      };
    }
  }finally {
    revalidatePath("/login")
  }
}

export async  function LoginResendOTPAction() {
  try {
    
    const session_token = await getSessionCookie(); // Get cookies


    if (session_token === null) {
      throw new AppError("Enter email first", true);
    }

    const session_info = await readSessionByToken(session_token);

    if (session_info === null) {
      throw new AppError("Enter email first", true);
    }

    if (session_info.auth_state === "complete") {
      throw new AppError("User already logged in", true);
    }

    if (session_info.auth_state !== "otp") {
      throw new AppError("Enter email first", true);
    }

     const user = await db
      .select()
      .from(UserTable)
      .where(eq(UserTable.id, session_info.user_id));

    if (user.length === 0) {
      throw new AppError("User not found", true);
    }

    //More than 1 user exists for same id
    if (user.length >= 2) {
      throw new AppError(`User id conflict : ${session_info.user_id}`, false);
    }

    //Send OTP
    //Generate OTP
    const {otp} = await createOTP(user[0].email);

    if(process.env.NODE_ENV === "production") {
      after(async () => {
        try {
          await otp_mail(user[0].email,otp,`${user[0].first_name} ${user[0].last_name}`);
        } catch (error : any) {
          console.error(`LoginResendOTPAction : ${error.message}`);
        }
      });
    }else {
      console.log(otp);
    }

    return {
      message : "Success"
    }


  } catch (error : any) {
    if (
      typeof error.isOperational === "undefined" ||
      error.isOperational === false
    ) {
      console.error(`LoginResendOTPAction : ${error.message}`);
      return { error: "Server Error" };
    } else {
      return {
        error: error.message ? (error.message as string) : "Server Error",
      };
    }
  }finally {
    revalidatePath("/login")
  }
}

export async function LogoutAction() {
  try {
    
    const session_token = await getSessionCookie(); // Get cookies


    if (session_token === null) {
      throw new AppError("Login first", true);
    }

    const session_info = await readSessionByToken(session_token);

    if (session_info === null) {
      throw new AppError("Login first", true);
    }

    if (session_info.auth_state === "otp") {
      throw new AppError("Login first", true);
    }

    await invalidateSession(session_token); 

    await deleteSessionCookie();

    return {
      message : "Success"
    }


  } catch (error : any) {
    if (
      typeof error.isOperational === "undefined" ||
      error.isOperational === false
    ) {
      console.error(`LogoutAction : ${error.message}`);
      return { error: "Server Error" };
    } else {
      return {
        error: error.message ? (error.message as string) : "Server Error",
      };
    }
  }
}