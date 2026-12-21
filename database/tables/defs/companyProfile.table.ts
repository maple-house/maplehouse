import { sql } from "drizzle-orm";
import { check, pgTable, smallint, timestamp, varchar } from "drizzle-orm/pg-core";
import { addressRules, matches, PHONE, requiredAddress, trimmed } from "../helpers";

export const companyProfile = pgTable(
	"company_profile",
	{
		id: smallint("id").primaryKey().default(1),
		legalName: varchar("legal_name", { length: 200 }).notNull(),
		tradeName: varchar("trade_name", { length: 200 }),
		gstin: varchar("gstin", { length: 15 }).notNull(),
		...requiredAddress(),
		country: varchar("country", { length: 60 }).notNull().default("India"),
		email: varchar("email", { length: 254 }),
		phone: varchar("phone", { length: 20 }),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		check("company_profile_id_check", sql`${t.id} = 1`),
		...addressRules("company_profile", t),
		// The seller is always in India.
		check("company_profile_country_check", sql`${t.country} = 'India'`),
		trimmed("company_profile", t.legalName),
		trimmed("company_profile", t.tradeName),
		matches("company_profile", t.phone, PHONE),
		check(
			"company_profile_gstin_check",
			sql`${t.gstin} ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'`,
		),
		check("company_profile_gstin_state_check", sql`left(${t.gstin}, 2) = ${t.stateCode}`),
		check("company_profile_email_check", sql`${t.email} ~ '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'`),
	],
);

export type CompanyProfile = typeof companyProfile.$inferSelect;
export type NewCompanyProfile = typeof companyProfile.$inferInsert;
