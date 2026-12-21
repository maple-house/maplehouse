import { bigint, pgTable, primaryKey, timestamp, varchar } from "drizzle-orm/pg-core";
import { link, positive, timestamps, trimmed } from "../helpers";
import { distributors } from "./distributors.table";
import { productVariants } from "./productVariants.table";

const T = "distributor_rates_dlp";

export const distributorRatesDLP = pgTable(
	T,
	{
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		productId: bigint("product_id", { mode: "bigint" }).notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		dlpPaise: bigint("dlp_paise", { mode: "bigint" }).notNull(),
		supplierCode: varchar("supplier_code", { length: 50 }),
		archivedAt: timestamp("archived_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.supplierCode),
		primaryKey({ name: `${T}_pkey`, columns: [t.variantId, t.distributorId] }),
		link(`${T}_distributor_id_fkey`, [t.distributorId], [distributors.id]),
		link(
			`${T}_variant_id_product_id_fkey`,
			[t.variantId, t.productId],
			[productVariants.id, productVariants.productId],
		),
		positive(T, t.dlpPaise),
	],
);

export type DistributorRatesDLP = typeof distributorRatesDLP.$inferSelect;
export type NewDistributorRatesDLP = typeof distributorRatesDLP.$inferInsert;
