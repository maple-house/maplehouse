import { sql } from "drizzle-orm";
import { check, pgTable, smallint, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import { link, matches, timestamps } from "../helpers";
import { categories } from "./categories.table";

const T = "product_kinds";

export const productKinds = pgTable(
	T,
	{
		id: smallint("id").generatedAlwaysAsIdentity().primaryKey(),
		kind: varchar("kind", { length: 50 }).notNull(),
		categoryId: smallint("category_id").notNull(),
		attributeTable: varchar("attribute_table", { length: 70 }).notNull(),
		...timestamps(),
	},
	(t) => [
		matches("product_kinds", t.attributeTable, "^[a-z_]+$"),
		link(`${T}_category_id_fkey`, [t.categoryId], [categories.id]),
		uniqueIndex("product_kinds_kind_once").on(sql`lower(${t.kind})`),
		check("product_kinds_kind_trimmed", sql`${t.kind} = btrim(${t.kind}) AND ${t.kind} <> ''`),
	],
);

export type ProductKind = typeof productKinds.$inferSelect;
export type NewProductKind = typeof productKinds.$inferInsert;
