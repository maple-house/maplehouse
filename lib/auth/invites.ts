import {
	Account,
	accounts,
	admins,
	NewAccount,
	partners,
	priceSheetAssignments,
	priceSheets,
} from "@/database";
import { db } from "../db/postgres";
import type { AccountRole } from "@/constants/DATABASE";
import { hashToken, newToken } from "./secrets";
import { redis } from "../db/redis";
import { INVITE_SECONDS } from "@/constants/AUTH";
import ROUTES from "@/constants/ROUTES";
import { and, eq, isNull } from "drizzle-orm";

const { APP_URL } = process.env;
if (!APP_URL) throw new Error("APP_URL is not defined!");

type Invite = { accountId: string; version: number };

const ROLE_TABLE = { admin: admins, partner: partners } satisfies Record<AccountRole, unknown>;
const keyOf = (tokenHash: string) => `link:${tokenHash}`;

// No password here: the database starts every account as "invited"
export const addInvitedAccount = async (
	tx: Tx,
	data: Pick<NewAccount, "role" | "firstName" | "lastName" | "email" | "mobile">,
) => {
	const [account] = await tx.insert(accounts).values(data).returning();
	await tx.insert(ROLE_TABLE[account.role]).values({ id: account.id });
	return account;
};

// Only the newest link of an account works: making one deletes the one before it.
// APP_URL, not the request's Host header: a visitor can fake that one
export const createInviteLink = async ({ id, sessionVersion }: Account) => {
	const token = newToken();
	const invite: Invite = { accountId: id, version: sessionVersion };
	const hash = hashToken(token);
	await redis.set(keyOf(hash), JSON.stringify(invite), "EX", INVITE_SECONDS);
	// Swapped in one step, so two links made at the same moment cannot both survive
	const older = await redis.set(`newest_link:${id}`, hash, "EX", INVITE_SECONDS, "GET");
	if (older) await redis.del(keyOf(older));
	return `${APP_URL}${ROUTES.SET_PASSWORD}?token=${token}`;
};

// The database raises session_version when a password, email or status changes so a link works once, and using it ends every other link of that account
export const findInvited = async (token: string, from: Pick<Tx, "select"> = db) => {
	const saved = await redis.get(keyOf(hashToken(token)));
	if (!saved) return null;

	const { accountId, version }: Invite = JSON.parse(saved);
	const [account] = await from
		.select()
		.from(accounts)
		.where(
			and(
				eq(accounts.id, accountId),
				eq(accounts.sessionVersion, version),
				eq(accounts.status, "invited"),
			),
		);

	return account ?? null;
};

// What a partner still needs before the database lets the account be active (accounts_check1, partner_has_sheet)
export const missingToActivate = async (tx: Tx, { id, role, mobileVerifiedAt }: Account) => {
	const missing: string[] = [];
	if (role === "admin") return missing;

	if (!mobileVerifiedAt) missing.push("a verified mobile number");

	const [sheet] = await tx
		.select({ id: priceSheets.id })
		.from(priceSheetAssignments)
		.innerJoin(priceSheets, eq(priceSheets.id, priceSheetAssignments.sheetId))
		.where(
			and(
				eq(priceSheetAssignments.partnerId, id),
				isNull(priceSheetAssignments.endedAt),
				isNull(priceSheets.archivedAt),
			),
		);

	if (!sheet) missing.push("a price sheet");

	return missing;
};
