import { bigint, check, pgTable, primaryKey, uuid, varchar } from "drizzle-orm/pg-core";
import { link, positive, timestamps } from "../helpers";
import { distributorRatesDLP } from "./distributorRatesDLP.table";
import { requirements } from "./requirements.table";
import { productVariants } from "./productVariants.table";
import { sql } from "drizzle-orm";

const T = "requirement_line_overrides";

export const requirementLineOverrides = pgTable(
	T,
	{
		requirementId: uuid("requirement_id").notNull(),
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		dealerPaise: bigint("dealer_paise", { mode: "bigint" }).notNull(),
		reason: varchar("reason", { length: 500 }).notNull(),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: `${T}_pkey`, columns: [t.requirementId, t.variantId] }),
		link(
			`${T}_variant_id_distributor_id_fkey`,
			[t.variantId, t.distributorId],
			[distributorRatesDLP.variantId, distributorRatesDLP.distributorId],
		),
		link(`${T}_requirement_id_fkey`, [t.requirementId], [requirements.id]),
		link(`${T}_variant_id_fkey`, [t.variantId], [productVariants.id]),
		positive(T, t.dealerPaise),
		check(`${T}_reason_check`, sql`${t.reason} ~ '\\S'`),
	],
);

export type RequirementLineOverride = typeof requirementLineOverrides.$inferSelect;
export type NewRequirementLIneOverride = typeof requirementLineOverrides.$inferInsert;
