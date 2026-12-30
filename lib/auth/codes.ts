import { CODE } from "@/constants/AUTH";
import { takeTry } from "./guards/tries";
import { AppError } from "../errors";
import { randomInt } from "node:crypto";
import { redis } from "../db/redis";
import { hashSecret, verifySecret } from "./secrets";
import { sendLogicCode } from "../mail";

const keysOf = (accountId: string) => ({
	code: `otp:${accountId}`,
	tries: `otp_tries:${accountId}`,
	sends: `otp_meta:${accountId}`,
});

export const sendCode = async ({ id, email }: { id: string; email: string }) => {
	const keys = keysOf(id);
	const { retryAt } = await takeTry(keys.sends, CODE.SENDS, CODE.SENDS_SECONDS);
	if (retryAt)
		throw new AppError("no_codes", `You have used all your codes. Try again after ${retryAt}.`);

	const code = String(randomInt(10 ** 6)).padStart(6, "0");
	await redis.set(keys.code, await hashSecret(code), "EX", CODE.SECONDS);
	await redis.del(keys.tries);
	sendLogicCode(email, code);
};

// "used_up": that was the last try on last code, so the account must be locked
export const checkCode = async (accountId: string, code: string): Promise<"ok" | "used_up"> => {
	const keys = keysOf(accountId);
	const saved = await redis.get(keys.code);
	const attempt = saved && (await takeTry(keys.tries, CODE.TRIES, CODE.SECONDS));
	if (!attempt || attempt.retryAt)
		throw new AppError("code_ended", "This code no longer works. Send a new one.");

	if (await verifySecret(saved, code)) {
		await redis.del(Object.values(keys));
		return "ok";
	}

	const left = CODE.TRIES - attempt.count;
	if (left > 0)
		throw new AppError(
			"wrong_code",
			`Wrong code. ${left} ${left === 1 ? "try" : "tries"} left.`,
		);

	const sent = Number(await redis.get(keys.sends));
	if (sent < CODE.SENDS) throw new AppError("wrong_code", "Wrong code. Send a new one.");

	await redis.del(Object.values(keys));
	return "used_up";
};
