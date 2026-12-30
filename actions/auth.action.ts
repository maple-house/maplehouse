"use server";

import {
	CODE_STEP_SECONDS,
	LOCK_SECONDS,
	PASSWORD,
	SESSION_SECONDS,
	START_PAGE,
} from "@/constants/AUTH";
import { accounts } from "@/database";
import { checkCaptcha } from "@/lib/auth/guards/captcha";
import { checkCode, sendCode } from "@/lib/auth/codes";
import { findInvited } from "@/lib/auth/invites";
import { hashSecret, verifySecret } from "@/lib/auth/secrets";
import { endSession, startSession } from "@/lib/auth/session";
import { clearPasswordTries, slowNextPassword, takePasswordTry } from "@/lib/auth/guards/tries";
import { currentVisitor } from "@/lib/auth/guards/visitor";
import { AppError } from "@/lib/errors";
import { action } from "@/lib/helpers/action";
import { formatDateTime } from "@/lib/helpers/date";
import { sendLoginWarning } from "@/lib/mail";
import { codeSchema, setPasswordSchema, signInSchema } from "@/lib/schemas/auth.schema";
import { pendingAccount } from "@/lib/viewer";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

const requirePending = async () => {
	const account = await pendingAccount();
	if (!account) throw new AppError("signed_out", "Your login timed out. Start again.");
	return account;
};

// Step 1: email and password. Sends the code
export const signIn = async (input: unknown) =>
	action({
		name: "auth.sign_in",
		access: "public",
		schema: signInSchema.extend({ captcha: z.string().max(2048) }),
		input,
		before: ({ captcha }) => checkCaptcha(captcha),
		run: async ({ data: { email, password }, tx }) => {
			const visitor = await currentVisitor();
			const count = await takePasswordTry(email, visitor.ip);

			const [account] = await tx
				.select()
				.from(accounts)
				.where(eq(sql`lower(${accounts.email})`, email));

			if (!(await verifySecret(account?.passwordHash, password))) {
				await slowNextPassword(email, visitor.ip, count);
				if (account && count === PASSWORD.TRIES) sendLoginWarning(account.email, visitor);
				throw new AppError("wrong_login", "Email or password is incorrect");
			}
			await clearPasswordTries(email, visitor.ip);

			// Said only after a correct password, so a stranger learns nothing about the account
			if (account.status === "invited")
				throw new AppError(
					"not_active",
					"Your password is set. Maple House still has to turn on your account.",
				);
			if (account.status !== "active")
				throw new AppError(
					"not_active",
					"This account is not active. Contact Maple House.",
				);
			if (account.loginLockedUntil && account.loginLockedUntil > new Date())
				throw new AppError(
					"locked",
					`Login is paused until ${formatDateTime(account.loginLockedUntil)}.`,
				);

			await sendCode(account);
			await startSession(
				{ accountId: account.id, version: account.sessionVersion, step: "code" },
				CODE_STEP_SECONDS,
			);
		},
	});

// Srep 2: teh email code. Gives the page to open, or the time the lock ends
export const submitCode = async (input: unknown) =>
	action({
		name: "auth.submit_code",
		access: "public",
		schema: codeSchema,
		input,
		run: async ({ data: { code }, tx }) => {
			const { id, email, role, sessionVersion } = await requirePending();

			if ((await checkCode(id, code)) === "used_up") {
				const loginLockedUntil = new Date(Date.now() + LOCK_SECONDS * 1000);
				// The database also raises session_version here, which ends every open login
				await tx.update(accounts).set({ loginLockedUntil }).where(eq(accounts.id, id));
				sendLoginWarning(email, await currentVisitor());
				// Returned, not thrown: an error would undo the lock
				return { lockedUntil: formatDateTime(loginLockedUntil) };
			}

			await startSession(
				{ accountId: id, version: sessionVersion, step: "done" },
				SESSION_SECONDS[role],
			);

			return { startPage: START_PAGE[role] };
		},
	});

export const resendCode = async () =>
	action({
		name: "auth.resend_code",
		access: "public",
		schema: z.undefined(),
		input: undefined,
		run: async () => sendCode(await requirePending()),
	});

export const signOut = async () =>
	action({
		name: "auth.sign_out",
		access: "public",
		schema: z.undefined(),
		input: undefined,
		run: endSession,
	});

// From the link in the invite email
export const setPassword = async (input: unknown) =>
	action({
		name: "auth.set_password",
		access: "public",
		schema: setPasswordSchema.extend({ token: z.string().max(100) }),
		input,
		run: async ({ data: { token, password }, tx }) => {
			const account = await findInvited(token, tx);
			const [saved] =
				account ?
					await tx
						.update(accounts)
						.set({
							passwordHash: await hashSecret(password),
							// Opening the link proves the email is theirs
							emailVerifiedAt: new Date(),
							// The database lets only an Admin turn on a partner
							status: account.role === "admin" ? "active" : "invited",
						})
						// Two clicks at once: the second finds a newer version and changes nothing
						.where(
							and(
								eq(accounts.id, account.id),
								eq(accounts.sessionVersion, account.sessionVersion),
							),
						)
						.returning({ id: accounts.id })
				:	[];

			if (!saved)
				throw new AppError(
					"link_ended",
					"This link no longer works. Ask Maple House for a new one.",
				);

			// Someone else may be logged in here, and the login page would open their account
			await endSession();
		},
	});
