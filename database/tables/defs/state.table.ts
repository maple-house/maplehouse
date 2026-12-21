import { sql } from "drizzle-orm";
import { check, pgTable, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const states = pgTable(
	"states",
	{
		code: varchar("code", { length: 2 }).primaryKey(),
		name: varchar("name", { length: 100 }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		uniqueIndex("states_name_once").on(sql`lower(${t.name})`),
		check("states_name_trimmed", sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
		check("states_code_check", sql`${t.code} ~ '^[0-9]{2}$'`),
	],
);

export type State = typeof states.$inferSelect;
export type NewState = typeof states.$inferInsert;
