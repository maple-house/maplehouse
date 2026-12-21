import {
	bigint,
	check,
	foreignKey,
	pgTable,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { trimmed } from "../helpers";
import { partners } from "./partners.table";
import { admins } from "./admins.table";
import { sql } from "drizzle-orm";

export const partnerBankAccounts = pgTable(
	"partner_bank_accounts",
	{
		id: bigint("id", { mode: "bigint" }).primaryKey().generatedAlwaysAsIdentity(),
		partnerId: uuid("partner_id").notNull(),
		holderName: varchar("holder_name", { length: 200 }).notNull(),
		accountNumber: varchar("account_number", { length: 18 }).notNull(),
		ifsc: varchar("ifsc", { length: 11 }).notNull(),
		bankName: varchar("bank_name", { length: 100 }).notNull(),
		status: varchar("status", { length: 30 }).notNull().default("pending"),
		decidedBy: uuid("decided_by"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		trimmed("partner_bank_accounts", t.holderName),
		trimmed("partner_bank_accounts", t.bankName),
		foreignKey({
			name: "partner_bank_accounts_partner_id_fkey",
			columns: [t.partnerId],
			foreignColumns: [partners.id],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		foreignKey({
			name: "partner_bank_accounts_decided_by_fkey",
			columns: [t.decidedBy],
			foreignColumns: [admins.id],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		check("partner_bank_accounts_ifsc_check", sql`${t.ifsc} ~ '^[A-Z]{4}0[A-Z0-9]{6}$'`),
		check(
			"partner_bank_accounts_account_number_check",
			sql`${t.accountNumber} ~ '^[0-9]{9,18}$'`,
		),
		check(
			"partner_bank_accounts_check",
			sql`(${t.status} = 'pending') = (${t.decidedBy} IS NULL)`,
		),
		check(
			"partner_bank_accounts_status_check",
			sql`${t.status} IN ('pending', 'approved', 'rejected', 'replaced')`,
		),
		uniqueIndex("one_approved_bank")
			.on(t.partnerId)
			.where(sql`${t.status} = 'approved'`),
	],
);

export type PartnerBankAccount = typeof partnerBankAccounts.$inferSelect;
export type NewPartnerBankAccount = typeof partnerBankAccounts.$inferInsert;
