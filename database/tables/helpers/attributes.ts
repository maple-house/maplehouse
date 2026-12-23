import {
	type AnyPgColumn,
	bigint,
	check,
	foreignKey,
	index,
	smallint,
	text,
} from "drizzle-orm/pg-core";
import { link, quoted, timestamps, trimmed } from "./shared";
import { products } from "../defs/products.table";
import { productVariants } from "../defs/productVariants.table";
import { sql } from "drizzle-orm";
import { dimensionsOptions } from "../defs/dimensionsOptions.table";
import { finishOptions } from "../defs/finishOptions.table";

/**
 * The columns every attributes table has: `variant_id` (PK), `product_id`, `kind_id` (defaults to this kind) and timestamps.
 * @param kindId the fixed kind id for this table, from `KIND.<kind>.id`
 * @example ...attributeKeys(KIND_ID),
 */
export const attributeKeys = (kindId: number) => ({
	variantId: bigint("variant_id", { mode: "bigint" }).primaryKey(),
	productId: bigint("product_id", { mode: "bigint" }).notNull(),
	kindId: smallint("kind_id").default(kindId).notNull(),
	...timestamps(),
});

type Keys = { variantId: AnyPgColumn; productId: AnyPgColumn; kindId: AnyPgColumn };

/**
 * The rules every attributes table has: links to `products(id, kind_id)` and `product_variants(id, product_id)`,
 * a check that `kind_id` equals this kind, and an index on `product_id`.
 * @param table the table name, from `KIND.<kind>.table`; constraint names start with it
 * @param byProduct the name of the `product_id` index, e.g. `"laminate_by_product"`
 * @param kindId the same kind id you passed to `attributeKeys`
 * @param t the table's columns (the callback's `t`)
 * @example (t) => [...attributeRules(T, "laminate_by_product", KIND_ID, t)]
 */
export const attributeRules = (table: string, byProduct: string, kindId: number, t: Keys) => [
	link(
		`${table}_product_id_kind_id_fkey`,
		[t.productId, t.kindId],
		[products.id, products.kindId],
	),
	link(
		`${table}_variant_id_product_id_fkey`,
		[t.variantId, t.productId],
		[productVariants.id, productVariants.productId],
	),
	check(`${table}_kind_id_check`, sql`${t.kindId} = ${sql.raw(String(kindId))}`),
	index(byProduct).on(t.productId),
];

/** A nullable `finish` column. Link it with `finishLink`. */
export const finishColumn = () => text("finish");
/** A nullable `dimensions` column. Link it with `dimensionsLink`. */
export const dimensionsColumn = () => text("dimensions");

/**
 * Links the column to `finish_options.code`. Renaming a code updates every row; deleting a code in use is refused.
 * @param table the table name; the FK is named `<table>_finish_fkey`
 * @param col the column made by `finishColumn()`
 * @example finishLink(T, t.finish)
 */
export const finishLink = (table: string, col: AnyPgColumn) =>
	foreignKey({
		name: `${table}_finish_fkey`,
		columns: [col],
		foreignColumns: [finishOptions.code],
	})
		.onUpdate("cascade")
		.onDelete("restrict");

/**
 * Links the column to `dimensions_options.code`. Renaming a code updates every row; deleting a code in use is refused.
 * @param table the table name; the FK is named `<table>_dimensions_fkey`
 * @param col the column made by `dimensionsColumn()`
 * @example dimensionsLink(T, t.dimensions)
 */
export const dimensionsLink = (table: string, col: AnyPgColumn) =>
	foreignKey({
		name: `${table}_dimensions_fkey`,
		columns: [col],
		foreignColumns: [dimensionsOptions.code],
	})
		.onUpdate("cascade")
		.onDelete("restrict");

/**
 * Checks that the hex is `#RRGGBB` and that the colour name has no spaces at the start or end.
 * @param table the table name; constraint names start with it
 * @param name the colour name column
 * @param hex the colour hex column
 * @example ...colourRules(T, t.colourName, t.colourHex)
 */
export const colourRules = (table: string, name: AnyPgColumn, hex: AnyPgColumn) => [
	check(`${table}_colour_hex_check`, sql`${hex} ~ '^#[0-9A-Fa-f]{6}$'`),
	trimmed(table, name),
];

/**
 * The column may be filled only when `type` is one of `types`; otherwise it must be NULL.
 * Named `<table>_<column>_used`.
 * @param table the table name
 * @param col the column that is only for some types
 * @param type the table's `type` column
 * @param types the type values allowed to fill it
 * @example usedOnly(T, t.materialUsed, t.type, ["hpl", "compact"])
 */
export const usedOnly = (
	table: string,
	col: AnyPgColumn,
	type: AnyPgColumn,
	types: readonly string[],
) =>
	check(
		`${table}_${col.name}_used`,
		sql`${col} IS NULL OR ${type} IN (${sql.raw(quoted(types))})`,
	);

/**
 * The SQL for the generated `complete` column: true when every required attribute is filled.
 * Join `requiredFor(...)` pieces with `AND`.
 * @param expr raw SQL; it isn't escaped, so build it only from your own constants
 * @example boolean("complete").generatedAlwaysAs(completeWhen([requiredFor("finish", ["hpl"])].join(" AND ")))
 */
export const completeWhen = (expr: string) => sql.raw(expr);

/**
 * One piece for `completeWhen`: the column must be filled when `type` is one of `types`.
 * @param col the DB column name (snake_case), not the TS key
 * @param types the type values that need it
 * @example requiredFor("finish", ["hpl", "compact"])
 */
export const requiredFor = (col: string, types: readonly string[]) =>
	`(${col} IS NOT NULL OR type NOT IN (${quoted(types)}))`;
