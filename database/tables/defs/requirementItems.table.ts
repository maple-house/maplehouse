import { bigint, integer, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { link, positive, timestamps } from "../helpers";
import { requirements } from "./requirements.table";
import { productVariants } from "./productVariants.table";

const T = "requirement_items";

export const requirementItems = pgTable(
	T,
	{
		requirementId: uuid("requirement_id").notNull(),
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		qty: integer("qty").notNull(),
		pricePaise: bigint("price_paise", { mode: "bigint" }),
		softOkPrice: bigint("soft_ok_price", { mode: "bigint" }),
		softOkFloor: bigint("soft_ok_floor", { mode: "bigint" }),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: `${T}_pkey`, columns: [t.requirementId, t.variantId] }),
		link(`${T}_requirement_id_fkey`, [t.requirementId], [requirements.id]),
		link(`${T}_variant_id_fkey`, [t.variantId], [productVariants.id]),
		positive(T, t.pricePaise),
		positive(T, t.qty),
	],
);

export type RequirementItem = typeof requirementItems.$inferSelect;
export type NewRequirementItem = typeof requirementItems.$inferInsert;
