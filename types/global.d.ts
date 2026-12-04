import { APP_ROLES } from "../constants/constants";
export {} ;

declare global {

    //Session Type
    interface UserSession {
        user_id: bigint;
        user_type : typeof APP_ROLES[number]
        created_at: number;
        expires_at: number;
        auth_state: "otp" | "complete";
    };

    //ENV Variable Type
    namespace NodeJS {
        interface ProcessEnv {
            NEXT_PUBLIC_APP_URL : string | undefined;
            REDIS_URL : string | undefined;
            DATABASE_URL : string | undefined;
            SESSION_SECRET : string | undefined;
            OTP_SECRET : string | undefined;
            SMTP_SERVER : string | undefined;
            BREVO_SMTP_USER : string | undefined;
            BREVO_SMTP_KEY : string | undefined;
            PASSWORD_PEPPER : string;
            CAPTCHA_SECRET : string;
            CAPTCHA_CLIENT_KEY : string;
        }
    }
    

}