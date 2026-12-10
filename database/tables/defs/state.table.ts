import { sql } from "drizzle-orm";
import { check, pgTable, timestamp, unique, varchar } from "drizzle-orm/pg-core";

export const states = pgTable(
	"states",
	{
		code: varchar("code", { length: 2 }).primaryKey(),
		name: varchar("name", { length: 100 }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		unique("states_name_key").on(t.name),
		check("states_code_check", sql`${t.code} ~ '^[0-9]{2}$'`),
	],
);

export type State = typeof states.$inferSelect;
export type NewState = typeof states.$inferInsert;
