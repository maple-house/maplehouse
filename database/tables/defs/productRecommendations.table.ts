import { KIND } from "@/constants/KINDS";
import { sql } from "drizzle-orm";
import { bigint, check, pgTable, primaryKey, smallint } from "drizzle-orm/pg-core";
import { link, timestamps } from "../helpers";
import { products } from "./products.table";

const T = "product_recommendations";
const RECOMMENDABLE = sql.raw(`${KIND.edge_band.id}, ${KIND.adhesive.id}`);

export const productRecommendations = pgTable(
	T,
	{
		productId: bigint("product_id", { mode: "bigint" }).notNull(),
		productKindId: smallint("product_kind_id").notNull(),
		recommendedId: bigint("recommended_id", { mode: "bigint" }).notNull(),
		recommendedKindId: smallint("recommended_kind_id").notNull(),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: `${T}_pkey`, columns: [t.productId, t.recommendedId] }),
		link(
			`${T}_product_id_product_kind_id_fkey`,
			[t.productId, t.productKindId],
			[products.id, products.kindId],
		),
		link(
			`${T}_recommended_id_recommended_kind_id_fkey`,
			[t.recommendedId, t.recommendedKindId],
			[products.id, products.kindId],
		),
		check(`${T}_product_kind_id_check`, sql`${t.productKindId} NOT IN (${RECOMMENDABLE})`),
		check(`${T}_recommended_kind_id_check`, sql`${t.recommendedKindId} IN (${RECOMMENDABLE})`),
	],
);

export type ProductRecommendation = typeof productRecommendations.$inferSelect;
export type NewProductRecommendation = typeof productRecommendations.$inferInsert;
