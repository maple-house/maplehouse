import {
	bigint,
	check,
	foreignKey,
	index,
	pgTable,
	smallint,
	timestamp,
	unique,
	uniqueIndex,
	varchar,
} from "drizzle-orm/pg-core";
import { brands } from "./brands.table";
import { collections } from "./collections.table";
import { productKinds } from "./productKinds.table";
import { sql } from "drizzle-orm";

export const products = pgTable(
	"products",
	{
		id: bigint("id", { mode: "bigint" }).generatedAlwaysAsIdentity().primaryKey(),
		kindId: smallint("kind_id").notNull(),
		brandId: bigint("brand_id", { mode: "bigint" }).notNull(),
		brandName: varchar("brand_name", { length: 100 }).notNull(),
		collectionId: bigint("collection_id", { mode: "bigint" }),
		name: varchar("name", { length: 100 }),
		code: varchar("code", { length: 50 }),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		unique("products_id_kind_id_key").on(t.id, t.kindId),
		unique("products_brand_id_code_key").on(t.brandId, t.code),
		foreignKey({
			name: "products_brand_id_brand_name_fkey",
			columns: [t.brandId, t.brandName],
			foreignColumns: [brands.id, brands.name],
		})
			.onUpdate("cascade")
			.onDelete("restrict"),
		foreignKey({
			name: "products_collection_id_brand_id_fkey",
			columns: [t.collectionId, t.brandId],
			foreignColumns: [collections.id, collections.brandId],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		foreignKey({
			name: "products_kind_id_fkey",
			columns: [t.kindId],
			foreignColumns: [productKinds.id],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		check("products_check", sql`num_nonnulls(${t.name}, ${t.code}) >= 1`),
		check("products_name_trimmed", sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
		check("products_code_trimmed", sql`${t.code} = btrim(${t.code}) AND ${t.code} <> ''`),
		uniqueIndex("one_name")
			.on(t.brandId, sql`lower(${t.name})`)
			.where(sql`${t.code} IS NULL`),
		index("products_brand_kind").on(t.brandId, t.kindId),
	],
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
