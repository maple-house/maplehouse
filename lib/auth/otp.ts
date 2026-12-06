import crypto from "crypto";
import { MEMORY_COST, OTP_LENGTH, OTP_META_PREFIX, OTP_PREFIX, OTP_RETRIES, OTP_VERIFICATION_ATTEMPTS, PARALLELISM, TIME_COST } from "@/constants/constants";
import { AppError } from "@/utils/error/AppError";
import { hash, verify } from "argon2"
import { redis } from "../redis/config";


const pepperEnv = process.env.OTP_SECRET;
if (!pepperEnv) throw new AppError("OTP Secret is not set", false);
const OTP_SECRET = Buffer.from(pepperEnv, "base64");

export async function createOTP(id : bigint) {

    const random_bits = crypto.randomInt(0, 10 ** OTP_LENGTH);
    const otp = random_bits.toString().padStart(OTP_LENGTH, "0");

    const otp_string = `${id}:${otp}`

    const result_hash = await hash(otp_string, {
        memoryCost: MEMORY_COST,
        timeCost: TIME_COST,
        parallelism: PARALLELISM,
        secret: OTP_SECRET,
    });

    return {otp, hash : result_hash}
    
}


export async function verifyOTP(otpHash : string, otp : string, id : bigint) {

    const otp_string = `${id}:${otp}`;

    //Verify the OTP
    const result = await verify(otpHash,otp_string,{secret : OTP_SECRET});

    return result

}

export async function getOTPState(user_id : bigint) {

    const otp_data = await redis.hgetall(`${OTP_PREFIX}:${user_id}`);
    const otp_meta_data = await redis.get(`${OTP_META_PREFIX}:${user_id}`);


    if(otp_meta_data === null) {
        throw new AppError("OTP not available",true)
    }

    const resend_attempts = parseInt(otp_meta_data);

    if(!Number.isInteger(resend_attempts) || resend_attempts < 0) {
        console.error(`Malformed otp data for ${user_id}`)
        throw new AppError("Server Error");
    }

    const is_locked = resend_attempts > OTP_RETRIES;

    const verification_attempts = is_locked ? 3 : parseInt(otp_data.attempt ?? "1");

    //TTL for OTP Meta
    const ttl = await redis.pttl(`${OTP_META_PREFIX}:${user_id}`);

    return {
        verification_attempts,
        resend_remaining : OTP_RETRIES - resend_attempts,
        lockdown : resend_attempts > OTP_RETRIES ? ttl : null,
        max_verification_attempts : OTP_VERIFICATION_ATTEMPTS,
        max_otp_resends : OTP_RETRIES
    }
}