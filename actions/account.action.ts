"use server";

import { z } from "zod";
import { addInvitedAccount, createInviteLink } from "@/lib/auth/invites";
import { action } from "@/lib/helpers/action";
import { sendInvite } from "@/lib/mail";
import { newAccountSchema } from "@/lib/schemas/account.schema";
import { accounts } from "@/database";
import { and, eq } from "drizzle-orm";
import { AppError } from "@/lib/errors";

export const addAccount = async (input: unknown) =>
	action({
		name: "account.add",
		access: "admin",
		schema: newAccountSchema,
		input,
		run: async ({ data, tx }) => {
			const account = await addInvitedAccount(tx, data);
			sendInvite(account, await createInviteLink(account));
			return { id: account.id };
		},
	});

export const resendInvite = async (input: unknown) =>
	action({
		name: "account.resend_invite",
		access: "admin",
		schema: z.object({ id: z.uuid() }),
		input,
		run: async ({ data: { id }, tx }) => {
			const [account] = await tx
				.select()
				.from(accounts)
				.where(and(eq(accounts.id, id), eq(accounts.status, "invited")));
			if (!account)
				throw new AppError("not_invited", "This account is not waiting for an invite.");
			sendInvite(account, await createInviteLink(account));
		},
	});
