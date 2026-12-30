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
import { notBlank, timestamps, trimmed } from "../helpers";
import { AccountRole } from "@/constants/DATABASE";

const T = "accounts";

export const accounts = pgTable(
	T,
	{
		id: uuid("id").primaryKey().defaultRandom(),
		role: varchar("role", { length: 30 }).$type<AccountRole>().notNull(),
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
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.firstName),
		trimmed(T, t.lastName),
		trimmed(T, t.gender),
		notBlank(T, t.passwordHash),
		unique(`${T}_id_role_key`).on(t.id, t.role),
		check(
			`${T}_status_check`,
			sql`${t.status} IN ('invited', 'active', 'restricted', 'deactivated')`,
		),
		check(`${T}_email_check`, sql`${t.email} ~ '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'`),
		check(`${T}_mobile_check`, sql`${t.mobile} ~ '^\\+91[6-9][0-9]{9}$'`),
		check(`${T}_role_check`, sql`${t.role} IN ('admin', 'partner')`),
		check(
			`${T}_check`,
			sql`${t.status} <> 'active' OR (${t.passwordHash} IS NOT NULL AND ${t.emailVerifiedAt} IS NOT NULL)`,
		),
		check(
			`${T}_check1`,
			sql`NOT (${t.status} = 'active' AND ${t.role} = 'partner') OR ${t.mobileVerifiedAt} IS NOT NULL`,
		),
		check(
			`${T}_check2`,
			sql`${t.status} NOT IN ('restricted', 'deactivated') OR ${t.deactivationReason} IS NOT NULL`,
		),
		uniqueIndex(`${T}_email_once`).on(sql`lower(${t.email})`),
		uniqueIndex(`${T}_mobile_once`).on(t.mobile),
	],
);

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
