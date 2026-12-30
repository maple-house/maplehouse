import { cache } from "react";
import { readSession } from "./auth/session";
import { db } from "./db/postgres";
import { accounts } from "@/database";
import { eq } from "drizzle-orm";
import { AccountRole } from "@/constants/DATABASE";
import ROUTES from "@/constants/ROUTES";
import { redirect } from "next/navigation";
import { START_PAGE } from "@/constants/AUTH";

// Asks Postgres every time, so a deactivated account or a raised session_version logs out at once
const accountAt = cache(async (step: SessionStep) => {
	const session = await readSession();
	if (session?.step !== step) return null;

	const [account] = await db
		.select({
			id: accounts.id,
			role: accounts.role,
			status: accounts.status,
			email: accounts.email,
			firstName: accounts.firstName,
			lastName: accounts.lastName,
			sessionVersion: accounts.sessionVersion,
		})
		.from(accounts)
		.where(eq(accounts.id, session.accountId));

	const valid = account?.status === "active" && account.sessionVersion === session.version;
	return valid ? account : null;
});

export const currentAccount = () => accountAt("done");

// Password accepted, email code still missing
export const pendingAccount = () => accountAt("code");

// For pages. Call it next to the data too: a layout does not stop its page from loading
export const requireRole = async (role: AccountRole) => {
	const account = await currentAccount();
	if (!account) redirect(ROUTES.LOGIN);
	if (account.role !== role) redirect(START_PAGE[account.role]);
	return account;
};
