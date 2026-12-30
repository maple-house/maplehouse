import { KINDS } from "@/constants/KINDS";
import { sql } from "drizzle-orm";
import { bigint, boolean, pgView, smallint } from "drizzle-orm/pg-core";

// variant_id, complete: one row per attribute row, across all 9 attribute tables
export const variantComplete = pgView("variant_complete", {
	variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
	complete: boolean("complete").notNull(),
}).as(
	sql.raw(KINDS.map((k) => `SELECT variant_id, complete FROM ${k.table}`).join("\nUNION ALL\n")),
);

// brand_id, kind_id: the kinds each brand has products in (served by products_brand_kind)
export const brandKinds = pgView("brand_kind", {
	brandId: bigint("brand_id", { mode: "bigint" }).notNull(),
	kindId: smallint("kind_id").notNull(),
}).as(sql`SELECT DISTINCT brand_id, kind_id FROM products`);
