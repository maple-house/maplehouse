import { bigint, pgTable, primaryKey } from "drizzle-orm/pg-core";
import { link, timestamps } from "../helpers";
import { distributorBrands } from "./distributorBrands.table";
import { brands } from "./brands.table";
import { priceSheetVersions } from "./priceSheetVersions.table";

const T = "price_sheet_brand_distributors";

export const priceSheetBrandDistributors = pgTable(
	T,
	{
		versionId: bigint("version_id", { mode: "bigint" }).notNull(),
		sheetId: bigint("sheet_id", { mode: "bigint" }).notNull(),
		brandId: bigint("brand_id", { mode: "bigint" }).notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: `${T}_pkey`, columns: [t.brandId, t.versionId] }),
		link(
			`${T}_brand_id_distributor_id_fkey`,
			[t.brandId, t.distributorId],
			[distributorBrands.brandId, distributorBrands.distributorId],
		),
		link(`${T}_brand_id_fkey`, [t.brandId], [brands.id]),
		link(
			`${T}_version_id_sheet_id_fkey`,
			[t.versionId, t.sheetId],
			[priceSheetVersions.id, priceSheetVersions.sheetId],
		),
	],
);

export type PriceSheetBrandDistributor = typeof priceSheetBrandDistributors.$inferSelect;
export type NewPriceSheetBrandDistributor = typeof priceSheetBrandDistributors.$inferInsert;
