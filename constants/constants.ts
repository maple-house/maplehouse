//Cookie
export const SESSION_COOKIE_NAME = "SSID";

//OTP 
export const OTP_LENGTH = 6; //Length of the OTP
export const OTP_RETRIES = 3; //How many OTPs a user can request
export const OTP_VERIFICATION_ATTEMPTS = 3; //Attempts given for each OTP
export const OTP_EXPIRY_TIME_SECONDS = 10 * 60; //10 Minutes
export const OTP_META_EXPIRY_TIME_SECONDS = 24 * 60 * 60; //24 Hours
export const OTP_RESEND_COOLDOWN_DURATION_SECONDS = 60 //1 Minute
export const OTP_VALIDATION_REGEX = /^\d+$/;

// OTP Prefixes
export const OTP_PREFIX = "otp:";
export const OTP_META_PREFIX = "otp_meta:"

//Session 
export const SESSION_PREFIX = "session:"; //Prefix by which session are stored in redis
export const TOKEN_BYTES = 32; //32 bytes or 256 bit size of the token
export const USER_INDEX_PREFIX = "user_sessions:"; //Prefix by which user hash are stored in redis

//Roles 
export const APP_ROLES = ["admin","client"] as const;

//Password
export const MEMORY_COST = 19456; // 19MiB
export const TIME_COST = 2;
export const PARALLELISM = 1;
export const PASSWORD_VERIFICATION_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s])\S{8,16}$/;
export const DEV_FAKE_IP = "127.0.0.1"
export const PASSWORD_PREFIX = "pass_meta:";
export const PASSWORD_FREE_ATTEMPTS = 3;          // failures before any delay
export const PASSWORD_MAX_ATTEMPTS = 10;          // lockdown on the 10th failure
export const PASSWORD_STEP_MS = 3 * 60 * 1000;    // delay grows 3 min per extra failure
export const PASSWORD_WINDOW_SEC = 24 * 60 * 60;  // counter resets after 24h without failures
export const PASSWORD_LOCK_SEC = 24 * 60 * 60;    // lockdown, counted from the 10th failure

//Mail
export const YEAR_EST = "2026";
export const SUPPORT_MAIL = "info.maplehouse.in";
export const APP_NAME = "Maple House";
export const BUSINESS_ADDRESS = "";