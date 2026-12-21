import { sql } from "drizzle-orm";
import { check, foreignKey, pgTable, smallint, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { matches } from "../helpers";
import { categories } from "./categories.table";

export const productKinds = pgTable(
	"product_kinds",
	{
		id: smallint("id").generatedAlwaysAsIdentity().primaryKey(),
		kind: varchar("kind", { length: 50 }).notNull(),
		categoryId: smallint("category_id").notNull(),
		attributeTable: varchar("attribute_table", { length: 70 }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		matches("product_kinds", t.attributeTable, "^[a-z_]+$"),
		foreignKey({
			name: "product_kinds_category_id_fkey",
			columns: [t.categoryId],
			foreignColumns: [categories.id],
		}),
		uniqueIndex("product_kinds_kind_once").on(sql`lower(${t.kind})`),
		check("product_kinds_kind_trimmed", sql`${t.kind} = btrim(${t.kind}) AND ${t.kind} <> ''`),
	],
);

export type ProductKind = typeof productKinds.$inferSelect;
export type NewProductKind = typeof productKinds.$inferInsert;
