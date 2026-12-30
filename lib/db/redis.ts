import Redis from "ioredis";

if (!process.env.REDIS_URL) throw new Error("REDIS_URL is not defined!");

const g = globalThis as unknown as { redis?: Redis };

export const redis =
	g.redis ??
	new Redis(process.env.REDIS_URL, {
		keyPrefix: process.env.NODE_ENV === "production" ? "live:" : "dev:",
	});

if (process.env.NODE_ENV !== "production") g.redis = redis;
