import { check, foreignKey, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { accounts } from "./accounts.table";
import { sql } from "drizzle-orm";
import { addressRules, notBlank, optionalAddress, trimmed } from "../helpers";

export const partners = pgTable(
	"partners",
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
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		foreignKey({
			name: "partners_id_role_fkey",
			columns: [t.id, t.role],
			foreignColumns: [accounts.id, accounts.role],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		...addressRules("partners", t),
		trimmed("partners", t.profession),
		trimmed("partners", t.professionOther),
		trimmed("partners", t.firmName),
		notBlank("partners", t.pinHash),
		check(
			"partners_default_target_bp_check",
			sql`${t.defaultTargetBp} >= 0 AND ${t.defaultTargetBp} <= 10000`,
		),
		check("partners_role_check", sql`${t.role} = 'partner'`),
	],
);

export type Partner = typeof partners.$inferSelect;
export type NewPartner = typeof partners.$inferInsert;
