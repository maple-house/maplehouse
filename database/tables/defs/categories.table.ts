import { sql } from "drizzle-orm";
import { check, pgTable, smallint, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const categories = pgTable(
	"categories",
	{
		id: smallint("id").generatedAlwaysAsIdentity().primaryKey(),
		name: varchar("name", { length: 100 }).notNull(),
		deprecatedAt: timestamp("deprecated_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		uniqueIndex("categories_name_once").on(sql`lower(${t.name})`),
		check("categories_name_trimmed", sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
	],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
