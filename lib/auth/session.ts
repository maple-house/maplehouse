import { cookies } from "next/headers";
import { redis } from "../db/redis";
import { hashToken, newToken } from "./secrets";

type Session = { accountId: string; version: number; step: SessionStep };

const secure = process.env.NODE_ENV === "production";
// __Host-: the browser accepts it only over HTTPS and only from this exact domain
const COOKIE = secure ? "__Host-session" : "session";

const setCookie = async (value: string, maxAge: number) =>
	(await cookies()).set(COOKIE, value, {
		httpOnly: true,
		secure,
		sameSite: "lax",
		path: "/",
		maxAge,
	});

const keyOf = (token: string) => `session:${hashToken(token)}`;

const currentKey = async () => {
	const token = (await cookies()).get(COOKIE)?.value;
	return token ? keyOf(token) : null;
};

export const readSession = async (): Promise<Session | null> => {
	const key = await currentKey();
	const saved = key && (await redis.get(key));
	return saved ? JSON.parse(saved) : null;
};

export const endSession = async () => {
	const key = await currentKey();
	if (key) await redis.del(key);
	// Not cookies().delete(): browsers ignore it for __Host- cookies because it is not "secure"
	await setCookie("", 0);
};

// Always a new token, so a cookie from before the login is worth nothing after it
export const startSession = async (session: Session, seconds: number) => {
	await endSession();
	const token = newToken();
	await redis.set(keyOf(token), JSON.stringify(session), "EX", seconds);
	await setCookie(token, seconds);
};
