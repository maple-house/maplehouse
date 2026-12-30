import { hash, verify } from "argon2";
import { createHash, randomBytes } from "node:crypto";

if (!process.env.AUTH_PEPPER) throw new Error("AUTH_PEPPER is not defined!");

const secret = Buffer.from(process.env.AUTH_PEPPER, "base64");

export const hashSecret = (text: string) =>
	hash(text, { memoryCost: 19456, timeCost: 2, parallelism: 1, secret });

// Checked when there is no real hash, so an unknown email takes as long as a known one
const decoy = hashSecret("no such account");

export const verifySecret = async (saved: string | null | undefined, text: string) => {
	const matches = await verify(saved ?? (await decoy), text, { secret });
	return !!saved && matches;
};

// For login cookies and email links. Redis holds only the hash, so a leaked store opens nothing
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
