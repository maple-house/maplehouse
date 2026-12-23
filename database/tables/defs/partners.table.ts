import { check, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { accounts } from "./accounts.table";
import { sql } from "drizzle-orm";
import { addressRules, link, notBlank, optionalAddress, timestamps, trimmed } from "../helpers";

const T = "partners";

export const partners = pgTable(
	T,
	{
		id: uuid("id").primaryKey(),
		role: varchar("role", { length: 30 }).notNull().default("partner"),
		profession: varchar("profession", { length: 30 }),
		professionOther: varchar("profession_other", { length: 100 }),
		firmName: varchar("firm_name", { length: 200 }),
		...optionalAddress(),
		defaultTargetBp: integer("default_target_bp"),
		pinHash: varchar("pin_hash", { length: 255 }),
		pinLockedAt: timestamp("pin_locked_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [
		link(`${T}_id_role_fkey`, [t.id, t.role], [accounts.id, accounts.role]),
		...addressRules(T, t),
		trimmed(T, t.profession),
		trimmed(T, t.professionOther),
		trimmed(T, t.firmName),
		notBlank(T, t.pinHash),
		check(
			`${T}_default_target_bp_check`,
			sql`${t.defaultTargetBp} >= 0 AND ${t.defaultTargetBp} <= 10000`,
		),
		check(`${T}_role_check`, sql`${t.role} = 'partner'`),
	],
);

export type Partner = typeof partners.$inferSelect;
export type NewPartner = typeof partners.$inferInsert;
