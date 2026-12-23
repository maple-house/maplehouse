import { sql } from "drizzle-orm";
import { check, pgTable, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { timestamps } from "../helpers";

const T = "states";

export const states = pgTable(
	T,
	{
		code: varchar("code", { length: 2 }).primaryKey(),
		name: varchar("name", { length: 100 }).notNull(),
		...timestamps(),
	},
	(t) => [
		uniqueIndex(`${T}_name_once`).on(sql`lower(${t.name})`),
		check(`${T}_name_trimmed`, sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
		check(`${T}_code_check`, sql`${t.code} ~ '^[0-9]{2}$'`),
	],
);

export type State = typeof states.$inferSelect;
export type NewState = typeof states.$inferInsert;
