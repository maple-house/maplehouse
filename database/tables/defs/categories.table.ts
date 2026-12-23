import { sql } from "drizzle-orm";
import { check, pgTable, smallint, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { timestamps } from "../helpers";

const T = "categories";

export const categories = pgTable(
	T,
	{
		id: smallint("id").generatedAlwaysAsIdentity().primaryKey(),
		name: varchar("name", { length: 100 }).notNull(),
		deprecatedAt: timestamp("deprecated_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [
		uniqueIndex(`${T}_name_once`).on(sql`lower(${t.name})`),
		check(`${T}_name_trimmed`, sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
	],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
