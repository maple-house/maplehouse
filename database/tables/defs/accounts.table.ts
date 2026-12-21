import { sql } from "drizzle-orm";
import {
	check,
	integer,
	pgTable,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { notBlank, trimmed } from "../helpers";

export const accounts = pgTable(
	"accounts",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		role: varchar("role", { length: 30 }).notNull(),
		status: varchar("status", { length: 30 }).notNull().default("invited"),
		firstName: varchar("first_name", { length: 100 }).notNull(),
		lastName: varchar("last_name", { length: 100 }).notNull(),
		gender: varchar("gender", { length: 30 }),
		email: varchar("email", { length: 254 }).notNull(),
		emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
		mobile: varchar("mobile", { length: 13 }).notNull(),
		mobileVerifiedAt: timestamp("mobile_verified_at", { withTimezone: true }),
		passwordHash: varchar("password_hash", { length: 255 }),
		sessionVersion: integer("session_version").notNull().default(1),
		deactivationReason: varchar("deactivation_reason", { length: 500 }),
		loginLockedUntil: timestamp("login_locked_until", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		trimmed("accounts", t.firstName),
		trimmed("accounts", t.lastName),
		trimmed("accounts", t.gender),
		notBlank("accounts", t.passwordHash),
		unique("accounts_id_role_key").on(t.id, t.role),
		check(
			"accounts_status_check",
			sql`${t.status} IN ('invited', 'active', 'restricted', 'deactivated')`,
		),
		check("accounts_email_check", sql`${t.email} ~ '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'`),
		check("accounts_mobile_check", sql`${t.mobile} ~ '^\\+91[6-9][0-9]{9}$'`),
		check("accounts_role_check", sql`${t.role} IN ('admin', 'partner')`),
		check(
			"accounts_check",
			sql`${t.status} <> 'active' OR (${t.passwordHash} IS NOT NULL AND ${t.emailVerifiedAt} IS NOT NULL)`,
		),
		check(
			"accounts_check1",
			sql`NOT (${t.status} = 'active' AND ${t.role} = 'partner') OR ${t.mobileVerifiedAt} IS NOT NULL`,
		),
		check(
			"accounts_check2",
			sql`${t.status} NOT IN ('restricted', 'deactivated') OR ${t.deactivationReason} IS NOT NULL`,
		),
		uniqueIndex("accounts_email_once").on(sql`lower(${t.email})`),
		uniqueIndex("accounts_mobile_once").on(t.mobile),
	],
);

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
