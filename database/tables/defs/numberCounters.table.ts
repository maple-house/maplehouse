import { check, integer, pgTable, primaryKey, varchar } from "drizzle-orm/pg-core";
import { matches, timestamps } from "../helpers";
import { sql } from "drizzle-orm";

const T = "number_counters";

export const numberCounters = pgTable(
	T,
	{
		prefix: varchar("prefix", { length: 4 }).notNull(),
		financialYear: varchar("financial_year", { length: 4 }).notNull(),
		lastNo: integer("last_no").notNull(),
		...timestamps(),
	},
	(t) => [
		matches(T, t.prefix, "^[A-Z]{1,4}$"),
		primaryKey({ name: `${T}_pkey`, columns: [t.prefix, t.financialYear] }),
		matches(T, t.financialYear, "^[0-9]{4}$"),
		check(`${T}_last_no_check`, sql`${t.lastNo} BETWEEN 1 AND 999999`),
	],
);

export type NumberCounter = typeof numberCounters.$inferSelect;
export type NewNumberCounter = typeof numberCounters.$inferInsert;
