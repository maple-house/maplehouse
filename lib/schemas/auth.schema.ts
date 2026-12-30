import { z } from "zod";
import { defaultPasswordRules, passwordRuleMet } from "../helpers/password-rules";

export const signInSchema = z.object({
	email: z
		.string()
		.trim()
		.toLowerCase()
		.max(254)
		.pipe(z.email("Enter a valid email, like name@studio.com")),
	password: z.string().min(1, "Enter your password").max(200, "This password is too long"),
});

export const codeSchema = z.object({
	code: z.string().regex(/^\d{6}$/, "Enter the 6 digit code"),
});

export const setPasswordSchema = z.object({
	password: z
		.string()
		.max(200, "This password is too long")
		.refine(
			(text) => defaultPasswordRules.every((rule) => passwordRuleMet(rule, text)),
			"This password does not meet every rule",
		),
});
