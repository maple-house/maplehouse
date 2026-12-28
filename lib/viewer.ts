import { accounts } from "@/database";
import { db } from "./db/postgres";
import { eq } from "drizzle-orm";

// shortcut: there is no login yet, so partners see nothing. Read the id from the session when login exists.
export const currentPartnerId = async () =>
	(process.env.NODE_ENV === "development" && process.env.DEV_PARTNER_ID) || null;

// shortcut: same as above. Put any account's id in DEV_ACCOUNT_ID
// With login: read the id from the session, and also compare its session_version with the account's

export const currentAccount = async () => {
	const id = process.env.NODE_ENV === "development" && process.env.DEV_ACCOUNT_ID;
	if (!id) return null;

	const [account] = await db
		.select({ id: accounts.id, role: accounts.role, status: accounts.status })
		.from(accounts)
		.where(eq(accounts.id, id));

	return account?.status === "active" ? account : null;
};

export type CurrentAccount = NonNullable<Awaited<ReturnType<typeof currentAccount>>>;
