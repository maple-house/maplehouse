import { sql } from "drizzle-orm";
import { check, pgTable, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const finishOptions = pgTable(
	"finish_options",
	{
		code: varchar("code", { length: 15 }).primaryKey(),
		name: varchar("name", { length: 100 }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		check("finish_options_code_check", sql`${t.code} = btrim(${t.code}) AND ${t.code} <> ''`),
		uniqueIndex("finish_options_name_once").on(sql`lower(${t.name})`),
		check("finish_options_name_trimmed", sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
	],
);

export type FinishOption = typeof finishOptions.$inferSelect;
export type NewFinishOption = typeof finishOptions.$inferInsert;
