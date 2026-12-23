import { sql } from "drizzle-orm";
import { check, pgTable, smallint, varchar } from "drizzle-orm/pg-core";
import { addressRules, matches, PHONE, requiredAddress, timestamps, trimmed } from "../helpers";

const T = "company_profile";

export const companyProfile = pgTable(
	T,
	{
		id: smallint("id").primaryKey().default(1),
		legalName: varchar("legal_name", { length: 200 }).notNull(),
		tradeName: varchar("trade_name", { length: 200 }),
		gstin: varchar("gstin", { length: 15 }).notNull(),
		...requiredAddress(),
		country: varchar("country", { length: 60 }).notNull().default("India"),
		email: varchar("email", { length: 254 }),
		phone: varchar("phone", { length: 20 }),
		...timestamps(),
	},
	(t) => [
		check(`${T}_id_check`, sql`${t.id} = 1`),
		...addressRules("company_profile", t),
		// The seller is always in India.
		check(`${T}_country_check`, sql`${t.country} = 'India'`),
		trimmed("company_profile", t.legalName),
		trimmed("company_profile", t.tradeName),
		matches("company_profile", t.phone, PHONE),
		check(
			`${T}_gstin_check`,
			sql`${t.gstin} ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'`,
		),
		check(`${T}_gstin_state_check`, sql`left(${t.gstin}, 2) = ${t.stateCode}`),
		check(`${T}_email_check`, sql`${t.email} ~ '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'`),
	],
);

export type CompanyProfile = typeof companyProfile.$inferSelect;
export type NewCompanyProfile = typeof companyProfile.$inferInsert;
