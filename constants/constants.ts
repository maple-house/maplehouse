//Cookie
export const SESSION_COOKIE_NAME = "SSID";

//OTP 
export const OTP_LENGTH = 6; //Length of the OTP
export const OTP_RETRIES = 3; //How many OTPs a user can request
export const OTP_VERIFICATION_ATTEMPTS = 3; //Attempts given for each OTP
export const OTP_VALIDATION_REGEX = /^\d+$/;


//OTP Durations
export const OTP_EXPIRY_TIME_SEC = 10 * 60; //10 Minutes
export const OTP_META_EXPIRY_TIME_SEC = 24 * 60 * 60; //24 Hours
export const OTP_RESEND_COOLDOWN_DURATION_SECONDS = 15 //15 sec

// OTP Prefixes
export const OTP_PREFIX = "otp";
export const OTP_META_PREFIX = "otp_meta";
export const OTP_LOCK_PREFIX = "otp_lock";
export const OTP_COOLDOWN_PREFIX = "otp_cd"

//Session 
export const SESSION_PREFIX = "session:"; //Prefix by which session are stored in redis
export const TOKEN_BYTES = 32; //32 bytes or 256 bit size of the token
export const USER_INDEX_PREFIX = "user_sessions:"; //Prefix by which user hash are stored in redis
export const SESSION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; //7 Days

//Roles 
export const APP_ROLES = ["admin","client"] as const;

//Hashing
export const MEMORY_COST = 19456; // 19MiB
export const TIME_COST = 2;
export const PARALLELISM = 1;
export const DUMMY_HASH  = "$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQ$RdescudvJCsgt3ub+b+dWRWJTmaaJObG"

//Password
export const PASSWORD_VERIFICATION_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s])\S{8,16}$/;
export const DEV_FAKE_IP = "127.0.0.1";
export const PASS_BACKOFF_EXP = 1.5;

//Password Key Prefixes
export const PASS_PREFIX = "pass_meta";
export const PASS_LOCK_PREFIX = "pass_lock";
export const PASS_EMAIL_PREFIX = "pass_email";

//Password Expiry Time
export const PASS_LOCK_EXPIRY_SEC = 10;                         //10 Sec 
export const PASS_EMAIL_EXPIRY_SEC = 60 * 60;                   //1 Hour
export const PASS_META_EXPIRY_SEC = 5 * 24 * 60 * 60;           //5 Days

//Password Attempts
export const PASS_EMAIL_ATTEMPTS = 50;
export const PASS_FREE_ATTEMPTS = 3;                            // failures before any delay
export const PASS_MAX_ATTEMPTS = 10;                            // lockdown on the 10th failure

//Password Durations
export const PASS_FINAL_LOCKDOWN_DURATION_SEC = 24 * 60 * 60;   //Final Lockdown Duration 24 hours
export const PASS_BACKOFF_STEPS_SEC = 3 * 60;                   //Backoff Step Duration 3 mins


//Mail
export const YEAR_EST = "2026";
export const SUPPORT_MAIL = "info.maplehouse.in";
export const APP_NAME = "Maple House";
export const BUSINESS_ADDRESS = "";

//Captcha
export const CAPTCHA_CLIENT_KEY = "0x4AAAAAAGfmit8BMvD_ZDL8";
export const CAPTCHA_CLIENT_DUMMY_KEY = "1x00000000000000000000AA"