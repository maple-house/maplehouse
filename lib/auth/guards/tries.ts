import { PASSWORD } from "@/constants/AUTH";
import { redis } from "@/lib/db/redis";
import { AppError } from "@/lib/errors";
import { formatDateTime } from "@/lib/helpers/date";
import { triesLeft } from "@/lib/helpers/text";

const TAKE = `
local used = tonumber(redis.call('GET', KEYS[1]) or '0')
if used >= tonumber(ARGV[1]) then return {used, redis.call('PTTL', KEYS[1])} end
redis.call('SET', KEYS[1], used + 1, 'EX', ARGV[2])
return {used + 1, 0}
`;

const after = (ms: number) => formatDateTime(new Date(Date.now() + ms));

// `retryAt` is set when no tries are left
export const takeTry = async (key: string, limit: number, seconds: number) => {
	const [count, wait] = (await redis.eval(TAKE, 1, key, limit, seconds)) as [number, number];
	return { count, retryAt: wait > 0 ? after(wait) : null };
};

const passwordKeys = (email: string, ip: string) => ({
	here: `pass_wrong:${email}:${ip}`,
	wait: `pass_wait:${email}:${ip}`,
	everywhere: `pass_wrong:${email}`,
});

// Marks the password field, so the message stays on the form
export const passwordError = (code: string, message: string) =>
	new AppError(code, message, { password: message });

const tooMany = (retryAt: string) =>
	passwordError("too_many", `Too many wrong tries. Try again after ${retryAt}.`);

// Counted before the password is checked. A correct password clears the count again
export const takePasswordTry = async (email: string, ip: string) => {
	const keys = passwordKeys(email, ip);
	const wait = await redis.pttl(keys.wait);
	if (wait > 0) throw tooMany(after(wait));

	const here = await takeTry(keys.here, PASSWORD.TRIES, PASSWORD.TRIES_SECONDS);
	if (here.retryAt) throw tooMany(here.retryAt);
	const everywhere = await takeTry(keys.everywhere, PASSWORD.EMAIL_TRIES, PASSWORD.EMAIL_SECONDS);
	if (everywhere.retryAt) throw tooMany(everywhere.retryAt);

	return here.count;
};

// Starts the wait when the free tries are used up, and gives what to tell the user.
// Unknown emails count too, so the number says nothing about whether an account exists
export const slowNextPassword = async (email: string, ip: string, count: number) => {
	const left = PASSWORD.FREE_TRIES - count;
	if (left > 0)
		return `${triesLeft(left)} before a ${PASSWORD.FIRST_WAIT_SECONDS / 60} minute wait.`;
	const seconds =
		count >= PASSWORD.TRIES ?
			PASSWORD.TRIES_SECONDS
		:	Math.round(PASSWORD.FIRST_WAIT_SECONDS * PASSWORD.WAIT_GROWTH ** -left);
	await redis.set(passwordKeys(email, ip).wait, 1, "EX", seconds);
	return `Try again after ${after(seconds * 1000)}.`;
};

export const clearPasswordTries = (email: string, ip: string) =>
	redis.del(Object.values(passwordKeys(email, ip)));
