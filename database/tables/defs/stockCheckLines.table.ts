import {
	bigint,
	check,
	date,
	integer,
	pgTable,
	primaryKey,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { link, notBlank, positive, timestamps } from "../helpers";
import { admins } from "./admins.table";
import { stockChecks } from "./stockChecks.table";
import { distributorRatesDLP } from "./distributorRatesDLP.table";
import { productVariants } from "./productVariants.table";
import { sql } from "drizzle-orm";

const T = "stock_check_lines";

export const stockCheckLines = pgTable(
	T,
	{
		checkId: uuid("check_id").notNull(),
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		requestedQty: integer("requested_qty").notNull(),
		askedAt: timestamp("asked_at", { withTimezone: true }).notNull(),
		availableQty: integer("available_qty"),
		expectedOn: date("expected_on"),
		comment: varchar("comment", { length: 500 }),
		answeredBy: uuid("answered_by"),
		answeredAt: timestamp("answered_at", { withTimezone: true }),
		acceptedQty: integer("accepted_qty"),
		...timestamps(),
	},
	(t) => [
		notBlank(T, t.comment),
		primaryKey({ name: `${T}_pkey`, columns: [t.checkId, t.variantId] }),
		link(`${T}_answered_by_fkey`, [t.answeredBy], [admins.id]),
		link(`${T}_check_id_fkey`, [t.checkId], [stockChecks.id]),
		link(
			`${T}_variant_id_distributor_id_fkey`,
			[t.variantId, t.distributorId],
			[distributorRatesDLP.variantId, distributorRatesDLP.distributorId],
		),
		link(`${T}_variant_id_fkey`, [t.variantId], [productVariants.id]),
		check(`${T}_check`, sql`${t.availableQty} BETWEEN 0 AND ${t.requestedQty}`),
		check(`${T}_check1`, sql`${t.acceptedQty} BETWEEN 0 AND ${t.requestedQty}`),
		check(
			`${T}_check2`,
			sql`${t.availableQty} >= ${t.requestedQty} OR ${t.expectedOn} IS NOT NULL`,
		),
		positive(T, t.requestedQty),
	],
);

export type StockCheckLine = typeof stockCheckLines.$inferSelect;
export type NewStockCheckLine = typeof stockCheckLines.$inferInsert;
