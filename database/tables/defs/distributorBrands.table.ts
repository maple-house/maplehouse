import { bigint, pgTable, primaryKey } from "drizzle-orm/pg-core";
import { link, timestamps } from "../helpers";
import { brands } from "./brands.table";
import { distributors } from "./distributors.table";

const T = "distributor_brands";

export const distributorBrands = pgTable(
	T,
	{
		brandId: bigint("brand_id", { mode: "bigint" }).notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: `${T}_pkey`, columns: [t.brandId, t.distributorId] }),
		link(`${T}_brand_id_fkey`, [t.brandId], [brands.id]),
		link(`${T}_distributor_id_fkey`, [t.distributorId], [distributors.id]),
	],
);

export type DistributorBrand = typeof distributorBrands.$inferSelect;
export type NewDistributorBrand = typeof distributorBrands.$inferInsert;
