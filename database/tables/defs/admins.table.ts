import { check, foreignKey, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { accounts } from "./accounts.table";
import { sql } from "drizzle-orm";

export const admins = pgTable(
	"admins",
	{
		id: uuid("id").primaryKey(),
		role: varchar("role", { length: 30 }).notNull().default("admin"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		foreignKey({
			name: "admins_id_role_fkey",
			columns: [t.id, t.role],
			foreignColumns: [accounts.id, accounts.role],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		check("admins_role_check", sql`${t.role} = 'admin'`),
	],
);

export type Admin = typeof admins.$inferSelect;
export type NewAdmin = typeof admins.$inferInsert;
