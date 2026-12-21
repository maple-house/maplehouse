import { pgTable, varchar } from "drizzle-orm/pg-core";
import { matches, oneOf, timestamps } from "../helpers";
import { NUMBER_FORMAT_KINDS, NumberFormatKind } from "@/constants/DATABASE";

const T = "number_formats";

export const numberFormats = pgTable(
	T,
	{
		kind: varchar("kind", { length: 30 }).$type<NumberFormatKind>().primaryKey(),
		prefix: varchar("prefix", { length: 4 }).notNull(),
		...timestamps(),
	},
	(t) => [oneOf(T, t.kind, NUMBER_FORMAT_KINDS), matches(T, t.prefix, "^[A-Z]{1,4}$")],
);

export type NumberFormat = typeof numberFormats.$inferSelect;
export type NewNumberFormat = typeof numberFormats.$inferInsert;
