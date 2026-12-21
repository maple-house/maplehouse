import { sql } from "drizzle-orm";
import { check, numeric, pgTable, timestamp, unique, varchar } from "drizzle-orm/pg-core";

export const dimensionsOptions = pgTable(
	"dimensions_options",
	{
		code: varchar("code", { length: 30 }).primaryKey(),
		lengthFt: numeric("length_ft", { precision: 6, scale: 2 }).notNull(),
		widthFt: numeric("width_ft", { precision: 6, scale: 2 }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		unique("dimensions_options_size_key").on(t.lengthFt, t.widthFt),
		check("dimensions_options_code_check", sql`${t.code} = btrim(${t.code}) AND ${t.code} <> ''`),
		check("dimensions_options_size_check", sql`${t.lengthFt} > 0 AND ${t.widthFt} > 0`),
	],
);

export type DimensionsOption = typeof dimensionsOptions.$inferSelect;
export type NewDimensionsOption = typeof dimensionsOptions.$inferInsert;
