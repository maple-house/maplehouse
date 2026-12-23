import {
	bigint,
	check,
	foreignKey,
	index,
	pgTable,
	smallint,
	unique,
	uniqueIndex,
	varchar,
} from "drizzle-orm/pg-core";
import { brands } from "./brands.table";
import { collections } from "./collections.table";
import { productKinds } from "./productKinds.table";
import { sql } from "drizzle-orm";
import { timestamps } from "../helpers";

const T = "products";

export const products = pgTable(
	T,
	{
		id: bigint("id", { mode: "bigint" }).generatedAlwaysAsIdentity().primaryKey(),
		kindId: smallint("kind_id").notNull(),
		brandId: bigint("brand_id", { mode: "bigint" }).notNull(),
		brandName: varchar("brand_name", { length: 100 }).notNull(),
		collectionId: bigint("collection_id", { mode: "bigint" }),
		name: varchar("name", { length: 100 }),
		code: varchar("code", { length: 50 }),
		...timestamps(),
	},
	(t) => [
		unique(`${T}_id_kind_id_key`).on(t.id, t.kindId),
		unique(`${T}_brand_id_code_key`).on(t.brandId, t.code),
		foreignKey({
			name: `${T}_brand_id_brand_name_fkey`,
			columns: [t.brandId, t.brandName],
			foreignColumns: [brands.id, brands.name],
		})
			.onUpdate("cascade")
			.onDelete("restrict"),
		foreignKey({
			name: `${T}_collection_id_brand_id_fkey`,
			columns: [t.collectionId, t.brandId],
			foreignColumns: [collections.id, collections.brandId],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		foreignKey({
			name: `${T}_kind_id_fkey`,
			columns: [t.kindId],
			foreignColumns: [productKinds.id],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		check(`${T}_check`, sql`num_nonnulls(${t.name}, ${t.code}) >= 1`),
		check(`${T}_name_trimmed`, sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
		check(`${T}_code_trimmed`, sql`${t.code} = btrim(${t.code}) AND ${t.code} <> ''`),
		uniqueIndex("one_name")
			.on(t.brandId, sql`lower(${t.name})`)
			.where(sql`${t.code} IS NULL`),
		index(`${T}_brand_kind`).on(t.brandId, t.kindId),
	],
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
