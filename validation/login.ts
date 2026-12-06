import { OTP_VALIDATION_REGEX, PASSWORD_VERIFICATION_REGEX } from "@/constants/constants";
import z from "zod";

const LoginEmailValidationSchema = z.object({
    email : z.email({error : "Invalid Email"}),
    password : z.string({error : "Invalid Password"}).regex(PASSWORD_VERIFICATION_REGEX, {error : "Invalid Password"}),
    turnstileToken: z
    .string({ error : "Verification is required" })
    .min(1, "Verification is required")
    .max(2048, "Invalid verification token"),
})

type TypeLoginEmailValidationSchema = z.infer<typeof LoginEmailValidationSchema>;


const LoginOTPValidationSchema = z.object({
    otp : z.string({error : "Required OTP"}).length(6,{error : "Invalid OTP"}).regex(OTP_VALIDATION_REGEX,{error : "Invalid OTP"}),
})

type TypeLoginOTPValidationSchema = z.infer<typeof LoginOTPValidationSchema>;

export {LoginEmailValidationSchema, LoginOTPValidationSchema}

export type {TypeLoginEmailValidationSchema, TypeLoginOTPValidationSchema}