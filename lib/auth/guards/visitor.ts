import { headers } from "next/headers";
import { userAgent } from "next/server";

// Vercel sets these headers itself, so a visitor cannot fake them there
export const currentVisitor = async () => {
	const list = await headers();
	const { browser, os } = userAgent({ headers: list });
	const city = list.get("x-vercel-ip-city");

	return {
		ip: list.get("x-real-ip") ?? "unknown",
		place: city ? decodeURIComponent(city) : "unknown",
		device: [browser.name, os.name].filter(Boolean).join(" on ") || "Unknown",
	};
};
