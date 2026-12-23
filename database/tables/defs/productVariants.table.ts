import { sql } from "drizzle-orm";
import {
	bigint,
	boolean,
	check,
	foreignKey,
	index,
	integer,
	pgTable,
	unique,
	uniqueIndex,
	varchar,
} from "drizzle-orm/pg-core";
import { timestamps, trimmed } from "../helpers";
import { products } from "./products.table";

const T = "product_variants";

export const productVariants = pgTable(
	T,
	{
		id: bigint("id", { mode: "bigint" }).generatedAlwaysAsIdentity().primaryKey(),
		productId: bigint("product_id", { mode: "bigint" }).notNull(),
		isMain: boolean("is_main").default(false).notNull(),
		onDemand: boolean("on_demand").default(false).notNull(),
		internalSku: varchar("internal_sku", { length: 50 }),
		externalSku: varchar("external_sku", { length: 50 }),
		sellingUnit: varchar("selling_unit", { length: 30 }),
		hsn: varchar("hsn", { length: 8 }),
		gstBp: integer("gst_bp").default(1800),
		mrpPaise: bigint("mrp_paise", { mode: "bigint" }),
		returnDays: integer("return_days").default(0),
		status: varchar("status", { length: 30 }).default("draft").notNull(),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.sellingUnit),
		uniqueIndex(`${T}_external_sku_key`).on(sql`lower(${t.externalSku})`),
		check(
			`${T}_external_sku_trimmed`,
			sql`${t.externalSku} = btrim(${t.externalSku}) AND ${t.externalSku} <> ''`,
		),
		uniqueIndex(`${T}_internal_sku_key`).on(sql`lower(${t.internalSku})`),
		check(
			`${T}_internal_sku_trimmed`,
			sql`${t.internalSku} = btrim(${t.internalSku}) AND ${t.internalSku} <> ''`,
		),
		unique(`${T}_id_product_id_key`).on(t.id, t.productId),
		foreignKey({
			name: `${T}_product_id_fkey`,
			columns: [t.productId],
			foreignColumns: [products.id],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		check(`${T}_hsn_check`, sql`${t.hsn} ~ '^[0-9]{4}([0-9]{2}){0,2}$'`),
		check(
			`${T}_check`,
			sql`${t.status} <> 'active' OR (
                num_nulls(${t.mrpPaise}, ${t.returnDays}, ${t.sellingUnit}, ${t.hsn}, ${t.gstBp}) = 0
                AND ${t.sellingUnit} ~ '[^[:space:]]'
                AND ${t.hsn} ~ '[^[:space:]]'
            )`,
		),
		check(`${T}_gst_bp_check`, sql`${t.gstBp} BETWEEN 0 AND 10000`),
		check(`${T}_mrp_paise_check`, sql`${t.mrpPaise} > 0`),
		check(`${T}_return_days_check`, sql`${t.returnDays} >= 0`),
		check(
			`${T}_status_check`,
			sql`${t.status} IN ('draft', 'active', 'inactive', 'discontinued', 'archived')`,
		),
		uniqueIndex("one_main")
			.on(t.productId)
			.where(sql`${t.isMain} = true`),
		index("variants_by_product").on(t.productId),
	],
);

export type ProductVariant = typeof productVariants.$inferSelect;
export type NewProductVariant = typeof productVariants.$inferInsert;
