import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

if (!process.env.TURNSTILE_SECRET_KEY) throw new Error("TURNSTILE_SECRET_KEY is not defined!");

// No anser from Cloudflare counts as a "no"
export const checkCaptcha = async (response: string) => {
	const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
		method: "POST",
		body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response }),
		signal: AbortSignal.timeout(5000),
	})
		.then((reply) => reply.json())
		.catch((err) => logger.error({ err }, "Captcha check failed"));

	if (result?.success != true)
		throw new AppError("captcha", "We could not check that you are human. Try again.");
};
