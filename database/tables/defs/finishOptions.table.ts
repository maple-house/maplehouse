import { sql } from "drizzle-orm";
import { check, pgTable, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { timestamps } from "../helpers";

const T = "finish_options";

export const finishOptions = pgTable(
	T,
	{
		code: varchar("code", { length: 15 }).primaryKey(),
		name: varchar("name", { length: 100 }).notNull(),
		...timestamps(),
	},
	(t) => [
		check(`${T}_code_check`, sql`${t.code} = btrim(${t.code}) AND ${t.code} <> ''`),
		uniqueIndex(`${T}_name_once`).on(sql`lower(${t.name})`),
		check(`${T}_name_trimmed`, sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
	],
);

export type FinishOption = typeof finishOptions.$inferSelect;
export type NewFinishOption = typeof finishOptions.$inferInsert;
