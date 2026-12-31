"use server";

import { z } from "zod";
import { addInvitedAccount, createInviteLink } from "@/lib/auth/invites";
import { action } from "@/lib/action";
import { sendInvite } from "@/lib/mail";
import { newAccountSchema } from "@/lib/schemas/account.schema";
import { accounts } from "@/database";
import { and, eq } from "drizzle-orm";
import { AppError } from "@/lib/errors";

const createAccount = async ({
	data,
	tx,
}: ActionContext<typeof newAccountSchema, CurrentAccount>) => {
	const account = await addInvitedAccount(tx, data);
	sendInvite(account, await createInviteLink(account));
	return { id: account.id };
};

export const addAccount = async (input: unknown) =>
	action({
		name: "account.add",
		access: "admin",
		schema: newAccountSchema,
		input,
		run: createAccount,
	});

const resendInviteInput = z.object({ id: z.uuid() });

const sendNewInvite = async ({
	data: { id },
	tx,
}: ActionContext<typeof resendInviteInput, CurrentAccount>) => {
	const [account] = await tx
		.select()
		.from(accounts)
		.where(and(eq(accounts.id, id), eq(accounts.status, "invited")));
	if (!account) throw new AppError("not_invited", "This account is not waiting for an invite.");
	sendInvite(account, await createInviteLink(account));
};

export const resendInvite = async (input: unknown) =>
	action({
		name: "account.resend_invite",
		access: "admin",
		schema: resendInviteInput,
		input,
		run: sendNewInvite,
	});
