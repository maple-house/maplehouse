import { sql } from "drizzle-orm";
import { check, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const finishOptions = pgTable(
	"finish_options",
	{
		code: varchar("code", { length: 15 }).primaryKey(),
		name: varchar("name", { length: 100 }).unique().notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [check("finish_options_code_check", sql`btrim(${t.code}) <> ''`)],
);

export type FinishOption = typeof finishOptions.$inferSelect;
export type NewFinishOption = typeof finishOptions.$inferInsert;
