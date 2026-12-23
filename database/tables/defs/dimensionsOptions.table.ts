import { sql } from "drizzle-orm";
import { check, numeric, pgTable, unique, varchar } from "drizzle-orm/pg-core";
import { timestamps } from "../helpers";

const T = "dimensions_options";

export const dimensionsOptions = pgTable(
	T,
	{
		code: varchar("code", { length: 30 }).primaryKey(),
		lengthFt: numeric("length_ft", { precision: 6, scale: 2 }).notNull(),
		widthFt: numeric("width_ft", { precision: 6, scale: 2 }).notNull(),
		...timestamps(),
	},
	(t) => [
		unique(`${T}_size_key`).on(t.lengthFt, t.widthFt),
		check(`${T}_code_check`, sql`${t.code} = btrim(${t.code}) AND ${t.code} <> ''`),
		check(`${T}_size_check`, sql`${t.lengthFt} > 0 AND ${t.widthFt} > 0`),
	],
);

export type DimensionsOption = typeof dimensionsOptions.$inferSelect;
export type NewDimensionsOption = typeof dimensionsOptions.$inferInsert;
