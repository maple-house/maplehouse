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
import {PASS_LOCK_EXPIRY_SEC, PASS_LOCK_PREFIX, PASS_EMAIL_PREFIX, PASS_EMAIL_ATTEMPTS, PASS_EMAIL_EXPIRY_SEC, PASS_PREFIX, PASS_META_EXPIRY_SEC, PASS_MAX_ATTEMPTS, PASS_FINAL_LOCKDOWN_DURATION_SEC, PASS_FREE_ATTEMPTS, PASS_BACKOFF_STEPS_SEC, PASS_BACKOFF_EXP, DUMMY_HASH, OTP_LOCK_PREFIX, OTP_PREFIX, OTP_META_PREFIX, OTP_EXPIRY_TIME_SEC, OTP_META_EXPIRY_TIME_SEC, OTP_RETRIES, OTP_VERIFICATION_ATTEMPTS, SESSION_EXPIRY_MS, OTP_RESEND_COOLDOWN_DURATION_SECONDS, OTP_COOLDOWN_PREFIX} from "@/constants/constants";
import { redis } from "@/lib/redis/config";
import { lockdown_mail } from "@/lib/mail/lockdown_mail";
import { assertExec } from "@/lib/redis/utils";
import { verifyTurnstile } from "@/lib/auth/captcha";

export async function LoginEmailAction(formState: TypeLoginEmailValidationSchema) {

  let lock_key : string | null =  null //Initiate lock key

  try {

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
    assertExec(info);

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

    /* ---- Actual verification logic 
            Select user from db and verify if the password matches
    */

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

      //Check if the account is in otp lockdown 
      const sent_otp_data = await redis.get(`${OTP_META_PREFIX}:${user[0].id}`);

      //The user has already requested otp
      if(sent_otp_data !== null) {
        
        //Transform the data to int
        const sent_otp_count = parseInt(sent_otp_data);
        
        //Check if the data is valid
        if(!Number.isInteger(sent_otp_count) || sent_otp_count < 0) {
          throw new AppError(`Malformed OTP Meta Data for account ${email}`,false);
        }
        
        //Throw error if the user account is in otp lockdown
        if(sent_otp_count >= OTP_RETRIES) {
           throw new AppError("Unable to process request", true);
        }

      }
      
      //Generate OTP for a user corresponding to their id and it's corresponding hash
      const { otp, hash } = await createOTP(user[0].id);

      //Store OTP in redis along with the otp meta data

      //OTP Data
      //Records the otp hash, the time when otp was created and the attempts made at validating the otp
      const otp_data = {
        otp_hash : hash,
        created_at : now,
        attempt : 0,
      }

      //There exist another counter key (otp_meta_key) that records how may otp's are sent
      //If the otp sent exceed a certain threshold the account goes into lockdown for the remaining of the key ttl

      const otp_key = `${OTP_PREFIX}:${user[0].id}`;
      const otp_meta_key = `${OTP_META_PREFIX}:${user[0].id}`

      //Set the respective data, meta_data and expiry for the otp
      const otp_info = await redis.multi().hset(otp_key,otp_data).incr(otp_meta_key).expire(otp_key,OTP_EXPIRY_TIME_SEC).expire(otp_meta_key,OTP_META_EXPIRY_TIME_SEC).exec()

      //If the redis multi throws an error
      assertExec(otp_info)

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

      //Create Partial Session with auth_type of "otp" to indicate a partial auth completion
      const { token } = await createSession({
        user_id: user[0].id,
        user_type: user[0].role,
        auth_state: "otp",
        expiry_time: OTP_META_EXPIRY_TIME_SEC * 1000,
      });

      //Send session cookie to frontend 
      await setSessionCookie(
        token,
        new Date(new Date().getTime() + OTP_META_EXPIRY_TIME_SEC * 1000),
      );

      //Create OTP resend lock

      //Cooldown key
      const cd_key = `${OTP_COOLDOWN_PREFIX}:${user[0].id}`;

      //Set the key
      await redis.set(cd_key, "1", "EX", OTP_RESEND_COOLDOWN_DURATION_SECONDS);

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
    if(lock_key !== null){
      try { await redis.del(lock_key); } catch (e) { console.error("Email lock release failed", e) }
    }
    revalidatePath("/login");
  }
}

export async function LoginOTPAction(formState: TypeLoginOTPValidationSchema) {

  let lock_key : string | null =  null //Initiate lock key

  try {
    /* ---- Validate session first 
            This action will only be considered valid if the user have already entered valid email and password.
            After the user has passed the email/pass auth a session will be created with auth_type of "otp".
            Only request with a valid session and auth_type of "otp" will be accepted rest will be rejected.
    */

    //Get session token from cookie
    const session_token = await getSessionCookie(); // Get cookies

    //Check if the session token exists
    if (session_token === null) {
      //Session token doesn't exist throw error
      throw new AppError("Invalid Request", true);
    }
    
    //Read Session from the token
    const session_info = await readSessionByToken(session_token);

    //Check if the session exists
    if (session_info === null) {
      //Session doesn't exists then throw error
      throw new AppError("Invalid Request", true);
    }

    //If the user is already logged in
    if (session_info.auth_state === "complete") {
      throw new AppError("User already logged in", true);
    }

    /* ---- Validate the data provided by the user
            Also get user ip, device and location.
    */

    //Validation and cleaning of the provided otp via zod
    const { otp } = validation_wrapper(LoginOTPValidationSchema, formState);

    //Get requests ip address.
    //If the ip doesn't exist throws an error
    const ip_address = await getClientIp();

    //Get requests device.
    //If the device is not available gives out "Unknown Device"
    const device = await getClientDevice();

    //Get requests location.
    //If the location is not available gives out "Unknown Location"
    const location = await getClientLocation();  

    /* ---- Apply lock to user_id
            This ensures that as long as the lock is active in redis no other request from the same
            user_id can be accepted.
            This ensures sequential processing of the requests rather than parallel execution.

            Working : 
            A key is created for a user_id and stored in redis.
            After completion of the request the key is deleted.
            If another request arrives and sees the key active it is dropped immediately.
    */

    const temp_lock_key = `${OTP_LOCK_PREFIX}:${session_info.user_id}`; //Key which identifies the lock
    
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

    
    /* ---- Get the otp data and meta_data and verify the attempt made by the user.
    */

    //Current time
    const now = (new Date()).getTime();

    //Get the OTP Meta data and check if the account is in lockdown
    const otp_meta_key = `${OTP_META_PREFIX}:${session_info.user_id}`;

    //Get the otp sent counter
    const otp_meta_data = await redis.get(otp_meta_key);

    //Check if the counter is not null
    if(otp_meta_data === null) {
      throw new AppError("Invalid Request",true);
    }

    const otp_sent_counter = parseInt(otp_meta_data);

    if(!Number.isInteger(otp_sent_counter) || otp_sent_counter < 0)  {
      throw new AppError(`Malformed request for account ${session_info.user_id}`,false);
    }

    //The account is in lockdown is the otp_sent_counter is greater than otp retries
    if(otp_sent_counter > OTP_RETRIES) {

      //Get ttl of the otp meta data
      const ttl = await redis.pttl(otp_meta_key);

      //Thorow error
      throw new AppError(`Account in lockdown till ${new Date(now + ttl).toLocaleString("en-IN", {timeZone: "Asia/Kolkata"})}`,true)

    }
    
    //Get the otp data 

    type OTP_DATA = {
      attempt : string;
      created_at : string;
      otp_hash : string;
    }
    
    //OTP key
    const otp_key = `${OTP_PREFIX}:${session_info.user_id}`;

    //Get OTP Data
    const otp_data = await redis.hgetall(otp_key) as OTP_DATA;

    //If the OTP has expired and account has no resend attempts left the account goes into lockdown
    if(Object.keys(otp_data).length === 0 && otp_sent_counter === OTP_RETRIES) {

      //Increment the otp_meta counter so that the account goes into lockdown.
      //Reset it's expiry and delete the otp data key
      const lockdown_info = await redis.multi().incr(otp_meta_key).expire(otp_meta_key,OTP_META_EXPIRY_TIME_SEC).del(otp_key).exec();

      //If the redis transaction fails
      assertExec(lockdown_info);

      //Log the waning
      console.warn(`Account with id ${session_info.user_id} went into OTP lockdown`);

      //Send Mail to the user 

      //Check if the email exists in the db
      const user = await db.select().from(UserTable).where(eq(UserTable.id,session_info.user_id));

      //User exists within db
      if(user.length > 0) {

        const name = `${user[0].first_name} ${user[0].last_name}`;

        //Send Lockdown Mail if the user exists within db
        after(async () => {
          try {
            await lockdown_mail(user[0].email,name,new Date(now),`${location.country} | ${location.region} | ${location.city}`,`${device.browser} | ${device.deviceType} | ${device.os}`,ip_address)
          } catch (error : any) {
            console.error(`Couldn't send password lockdown mail : ${error.message}`);
          }
        });

        throw new AppError(`Account under lockdown till ${new Date(now + (OTP_META_EXPIRY_TIME_SEC * 1000)).toLocaleString("en-IN", {timeZone: "Asia/Kolkata"})}`, true);
      }
    } 

    //OTP data doesn't exist and account is not in lockdown means the otp has expired
    if(Object.keys(otp_data).length === 0) {
      throw new AppError("OTP expired", true);
    }
    
    //Transform Data
    const attempt = parseInt(otp_data.attempt);
    const created_at = parseInt(otp_data.created_at);

    //Validate Data consistency 
    if(!Number.isInteger(attempt) || !Number.isInteger(created_at) || attempt < 0 || created_at < 0) {
      throw new AppError(`OTP Data malformed ${session_info.user_id}`, false);
    }

    //User has exceeded verification attempts
    if(attempt >= OTP_VERIFICATION_ATTEMPTS && otp_sent_counter !== OTP_RETRIES) {
   
      throw new AppError("Verification attempts exceeded",true);
   
    }

    //Increment the failed attempt by 1 
    //If the verification is successful the key is deleted anyway so a increased failure count doesn't matter
    await redis.hincrby(otp_key,"attempt",1);

    //Verify the otp
    const result = await verifyOTP(otp_data.otp_hash, otp, session_info.user_id);

    if(result) {

      //Create New Session
      const new_session_token = await createSession({
        auth_state : "complete",
        user_id : session_info.user_id,
        user_type : session_info.user_type,
        expiry_time : SESSION_EXPIRY_MS,
      })

      //Send session cookie to frontend 
      await setSessionCookie(
        new_session_token.token,
        new Date(new Date().getTime() + SESSION_EXPIRY_MS),
      );

      //Remove the otp data and the meta data
      await redis.del(otp_key,otp_meta_key);

      //Remove old session
      await invalidateSession(session_token);

      //Return the user type
      return {
        message: "Success",
        role : session_info.user_type
      };

    }

    //Verification failed

    //Check if the resend ot attempts are all exhausted and if it's the last attempt
    if(otp_sent_counter === OTP_RETRIES && attempt >= OTP_VERIFICATION_ATTEMPTS - 1) {

      //Increment the otp_meta counter so that the account goes into lockdown.
      //Reset it's expiry and delete the otp data key
      const lockdown_info = await redis.multi().incr(otp_meta_key).expire(otp_meta_key,OTP_META_EXPIRY_TIME_SEC).del(otp_key).exec();

      //If the redis transaction fails
      assertExec(lockdown_info);

      //Log the waning
      console.warn(`Account with id ${session_info.user_id} went into OTP lockdown`);

      //Send Mail to the user 

      //Check if the email exists in the db
      const user = await db.select().from(UserTable).where(eq(UserTable.id,session_info.user_id));

      //User exists within db
      if(user.length > 0) {

        const name = `${user[0].first_name} ${user[0].last_name}`;

        //Send Lockdown Mail if the user exists within db
        after(async () => {
          try {
            await lockdown_mail(user[0].email,name,new Date(now),`${location.country} | ${location.region} | ${location.city}`,`${device.browser} | ${device.deviceType} | ${device.os}`,ip_address)
          } catch (error : any) {
            console.error(`Couldn't send password lockdown mail : ${error.message}`);
          }
        });

        //Throw Error with lockdown timer
        throw new AppError(`Account under lockdown till ${new Date(now + (OTP_META_EXPIRY_TIME_SEC * 1000)).toLocaleString("en-IN", {timeZone: "Asia/Kolkata"})}`, true);

      }

    }
 
    //Throw error of invalid otp
    throw new AppError("Invalid OTP", true);
    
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
    if(lock_key !== null){
      try { await redis.del(lock_key); } catch (e) { console.error("OTP lock release failed", e) }
    }
    revalidatePath("/login");
  }
}

export async  function LoginResendOTPAction() {

  let lock_key : string | null =  null //Initiate lock key

  try {

    /* ---- Validate session first 
            This action will only be considered valid if the user have already entered valid email and password.
            After the user has passed the email/pass auth a session will be created with auth_type of "otp".
            Only request with a valid session and auth_type of "otp" will be accepted rest will be rejected.
    */

    //Get session token from cookie
    const session_token = await getSessionCookie(); // Get cookies

    //Check if the session token exists
    if (session_token === null) {
      //Session token doesn't exist throw error
      throw new AppError("Invalid Request", true);
    }
    
    //Read Session from the token
    const session_info = await readSessionByToken(session_token);

    //Check if the session exists
    if (session_info === null) {
      //Session doesn't exists then throw error
      throw new AppError("Invalid Request", true);
    }

    //If the user is already logged in
    if (session_info.auth_state === "complete") {
      throw new AppError("User already logged in", true);
    }

    if(session_info.auth_state !== "otp") {
      throw new AppError("Invalid Request", true);
    }

    /* ---- Cooldown key
            Whenever a user resends an otp a key with ttl
            as long as this key is present no new resend requests are accepted
    */

    //Cooldown key
    const cd_key = `${OTP_COOLDOWN_PREFIX}:${session_info.user_id}`;

    //Set the key
    //NX is special argument that returns "OK" if the key was not present and sets the key
    //NX returns null if the key is already present
    const cd = await redis.set(cd_key, "1", "EX", OTP_RESEND_COOLDOWN_DURATION_SECONDS, "NX");

    if (cd === null) {
      const ms = await redis.pttl(cd_key);
      throw new AppError(`Wait for ${Math.max(1, Math.ceil(ms / 1000))} second(s)`, true);
    }

    /* ---- Apply lock to user_id
            This ensures that as long as the lock is active in redis no other request from the same
            user_id can be accepted.
            This ensures sequential processing of the requests rather than parallel execution.

            Working : 
            A key is created for a user_id and stored in redis.
            After completion of the request the key is deleted.
            If another request arrives and sees the key active it is dropped immediately.
    */

    const temp_lock_key = `${OTP_LOCK_PREFIX}:${session_info.user_id}`; //Key which identifies the lock
    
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

    /* ---- Get the otp data and meta_data and verify the attempt made by the user.
    */

    //Current time
    const now = (new Date()).getTime();

    //Get the OTP Meta data and check if the account is in lockdown
    const otp_meta_key = `${OTP_META_PREFIX}:${session_info.user_id}`;

    //Get the otp sent counter
    const otp_meta_data = await redis.get(otp_meta_key);

    //Check if the counter is not null
    if(otp_meta_data === null) {
      throw new AppError("Invalid Request",true);
    }

    const otp_sent_counter = parseInt(otp_meta_data);

    if(!Number.isInteger(otp_sent_counter) || otp_sent_counter < 0)  {
      throw new AppError(`Malformed request for account ${session_info.user_id}`,false);
    }

    //The account is in lockdown is the otp_sent_counter is greater than otp retries
    if(otp_sent_counter > OTP_RETRIES) {

      //Get ttl of the otp meta data
      const ttl = await redis.pttl(otp_meta_key);

      //Thorow error
      throw new AppError(`Account in lockdown till ${new Date(now + ttl).toLocaleString("en-IN", {timeZone: "Asia/Kolkata"})}`,true)

    }

    //OTP attempts exhausted
    if(otp_sent_counter === OTP_RETRIES) {

      throw new AppError("Out of OTP's",true);

    }

    //Find the user
    const user = await db.select().from(UserTable).where(eq(UserTable.id,session_info.user_id));

    //If i can't find the user in db
    if(user.length === 0) {
      throw new AppError(`User with id ${session_info.user_id} not found in db but has partial session`, false);
    }

    //Generate OTP for a user corresponding to their id and it's corresponding hash
    const { otp, hash } = await createOTP(user[0].id);

    //OTP Data
      //Records the otp hash, the time when otp was created and the attempts made at validating the otp
      const otp_data = {
        otp_hash : hash,
        created_at : now,
        attempt : 0,
      }

      //There exist another counter key (otp_meta_key) that records how may otp's are sent
      //If the otp sent exceed a certain threshold the account goes into lockdown for the remaining of the key ttl

      const otp_key = `${OTP_PREFIX}:${user[0].id}`;

      //Set the respective data, meta_data and expiry for the otp
      const otp_info = await redis.multi().hset(otp_key,otp_data).incr(otp_meta_key).expire(otp_key,OTP_EXPIRY_TIME_SEC).exec()

      //If the redis multi throws an error
      assertExec(otp_info)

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
    if (lock_key !== null) {
      try { await redis.del(lock_key); } catch (e) { console.error("Resend lock release failed", e); }
    }
    revalidatePath("/login");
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