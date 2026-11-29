//Cookie
export const SESSION_COOKIE_NAME = "SSID";

//OTP 
export const OTP_LENGTH = 6;
export const OTP_RETRIES = 3;
export const OTP_VERIFICATION_ATTEMPTS = 3;
export const OTP_EXPIRY_TIME_SECONDS = 10 * 60; //10 Minutes
export const OTP_META_EXPIRY_TIME_SECONDS = 24 * 60 * 60; //24 Hours
export const OTP_RESEND_COOLDOWN_DURATION_SECONDS = 60 //1 Minute

// OTP Prefixes
export const OTP_PREFIX = "otp:";
export const OTP_META_PREFIX = "otp_meta:"

//Session 
export const SESSION_PREFIX = "session:"; //Prefix by which session are stored in redis
export const TOKEN_BYTES = 32; //32 bytes or 256 bit size of the token
export const USER_INDEX_PREFIX = "user_sessions:"; //Prefix by which user hash are stored in redis