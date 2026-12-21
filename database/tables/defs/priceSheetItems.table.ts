import { bigint, boolean, check, index, pgTable, primaryKey } from "drizzle-orm/pg-core";
import { link, positive, timestamps } from "../helpers";
import { distributorRatesDLP } from "./distributorRatesDLP.table";
import { priceRules } from "./priceRules.table";
import { productVariants } from "./productVariants.table";
import { priceSheetVersions } from "./priceSheetVersions.table";
import { sql } from "drizzle-orm";

const T = "price_sheet_items";

export const priceSheetItems = pgTable(
	T,
	{
		versionId: bigint("version_id", { mode: "bigint" }).notNull(),
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		excluded: boolean("excluded").notNull().default(false),
		manual: boolean("manual").notNull().default(false),
		ruleId: bigint("rule_id", { mode: "bigint" }),
		distributorId: bigint("distributor_id", { mode: "bigint" }),
		dlpPaise: bigint("dlp_paise", { mode: "bigint" }),
		markupPaise: bigint("markup_paise", { mode: "bigint" }),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: `${T}_pkey`, columns: [t.versionId, t.variantId] }),
		link(
			`${T}_variant_id_distributor_id_fkey`,
			[t.variantId, t.distributorId],
			[distributorRatesDLP.variantId, distributorRatesDLP.distributorId],
		),
		link(`${T}_rule_id_fkey`, [t.ruleId], [priceRules.id]),
		link(`${T}_variant_id_fkey`, [t.variantId], [productVariants.id]),
		link(`${T}_version_id_fkey`, [t.versionId], [priceSheetVersions.id]),
		positive(T, t.dlpPaise),
		check(`${T}_markup_paise_check`, sql`${t.markupPaise} >= 0`),
		index(`${T}_variant_id_idx`).on(t.variantId),
	],
);

export type PriceSheetItem = typeof priceSheetItems.$inferSelect;
export type NewPriceSheetItem = typeof priceSheetItems.$inferInsert;
