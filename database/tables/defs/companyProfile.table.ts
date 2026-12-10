import { sql } from "drizzle-orm";
import { check, foreignKey, pgTable, smallint, timestamp, varchar } from "drizzle-orm/pg-core";
import { states } from "./state.table";

export const companyProfile = pgTable(
	"company_profile",
	{
		id: smallint("id").primaryKey().default(1),
		legalName: varchar("legal_name", { length: 200 }).notNull(),
		tradeName: varchar("trade_name", { length: 200 }),
		gstin: varchar("gstin", { length: 15 }).notNull(),
		addressLine1: varchar("address_line_1", { length: 200 }).notNull(),
		addressLine2: varchar("address_line_2", { length: 200 }),
		city: varchar("city", { length: 100 }).notNull(),
		stateCode: varchar("state_code", { length: 2 }).notNull(),
		postalCode: varchar("postal_code", { length: 6 }).notNull(),
		email: varchar("email", { length: 254 }),
		phone: varchar("phone", { length: 20 }),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		check("company_profile_id_check", sql`${t.id} = 1`),
		foreignKey({
			name: "company_profile_state_code_fkey",
			columns: [t.stateCode],
			foreignColumns: [states.code],
		}),
		check(
			"company_profile_gstin_check",
			sql`${t.gstin} ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'`,
		),
		check("company_profile_gstin_state_check", sql`left(${t.gstin}, 2) = ${t.stateCode}`),
	],
);

export type CompanyProfile = typeof companyProfile.$inferSelect;
export type NewCompanyProfile = typeof companyProfile.$inferInsert;
