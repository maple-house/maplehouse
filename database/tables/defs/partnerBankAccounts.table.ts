import { bigint, check, pgTable, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { link, timestamps, trimmed } from "../helpers";
import { partners } from "./partners.table";
import { admins } from "./admins.table";
import { sql } from "drizzle-orm";

const T = "partner_bank_accounts";

export const partnerBankAccounts = pgTable(
	T,
	{
		id: bigint("id", { mode: "bigint" }).primaryKey().generatedAlwaysAsIdentity(),
		partnerId: uuid("partner_id").notNull(),
		holderName: varchar("holder_name", { length: 200 }).notNull(),
		accountNumber: varchar("account_number", { length: 18 }).notNull(),
		ifsc: varchar("ifsc", { length: 11 }).notNull(),
		bankName: varchar("bank_name", { length: 100 }).notNull(),
		status: varchar("status", { length: 30 }).notNull().default("pending"),
		decidedBy: uuid("decided_by"),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.holderName),
		trimmed(T, t.bankName),
		link(`${T}_partner_id_fkey`, [t.partnerId], [partners.id]),
		link(`${T}_decided_by_fkey`, [t.decidedBy], [admins.id]),
		check(`${T}_ifsc_check`, sql`${t.ifsc} ~ '^[A-Z]{4}0[A-Z0-9]{6}$'`),
		check(`${T}_account_number_check`, sql`${t.accountNumber} ~ '^[0-9]{9,18}$'`),
		check(`${T}_check`, sql`(${t.status} = 'pending') = (${t.decidedBy} IS NULL)`),
		check(
			`${T}_status_check`,
			sql`${t.status} IN ('pending', 'approved', 'rejected', 'replaced')`,
		),
		uniqueIndex("one_approved_bank")
			.on(t.partnerId)
			.where(sql`${t.status} = 'approved'`),
	],
);

export type PartnerBankAccount = typeof partnerBankAccounts.$inferSelect;
export type NewPartnerBankAccount = typeof partnerBankAccounts.$inferInsert;
