import { z } from "zod";
import { ACCOUNT_ROLES } from "@/constants/DATABASE";
import { signInSchema } from "./auth.schema";

export const newAccountSchema = z.object({
	role: z.enum(ACCOUNT_ROLES),
	firstName: z.string().trim().min(1, "Enter the first name").max(100),
	lastName: z.string().trim().min(1, "Enter the last name").max(100),
	email: signInSchema.shape.email,
	mobile: z.string().regex(/^\+91[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
});
