import { bigint, check, integer, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { link, notNegative, paise, positive, runningId, timestamps } from "../helpers";
import { distributors } from "./distributors.table";
import { orders } from "./orders.table";
import { productVariants } from "./productVariants.table";
import { sql } from "drizzle-orm";

const T = "order_lines";

export const orderLines = pgTable(
	T,
	{
		id: runningId(),
		orderId: uuid("order_id").notNull(),
		lineNo: integer("line_no").notNull(),
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		qty: integer("qty").notNull(),
		returnDays: integer("return_days").notNull(),
		dispatchedQty: integer("dispatched_qty").notNull().default(0),
		deliveredQty: integer("delivered_qty").notNull().default(0),
		lastDeliveredAt: timestamp("last_delivered_at", { withTimezone: true }),
		paidPaise: paise("paid_paise").notNull(),
		marginPaise: paise("margin_paise").notNull(),
		returnedQty: integer("returned_qty").notNull().default(0),
		replacingQty: integer("replacing_qty").notNull().default(0),
		...timestamps(),
	},
	(t) => [
		unique(`${T}_order_id_id_key`).on(t.orderId, t.id),
		unique(`${T}_order_id_line_no_key`).on(t.orderId, t.lineNo),
		link(`${T}_distributor_id_fkey`, [t.distributorId], [distributors.id]),
		link(`${T}_order_id_fkey`, [t.orderId], [orders.id]),
		link(`${T}_variant_id_fkey`, [t.variantId], [productVariants.id]),
		check(
			`${T}_check`,
			sql`${t.returnedQty} + ${t.replacingQty} <= ${t.deliveredQty} AND ${t.deliveredQty} <= ${t.dispatchedQty} AND ${t.dispatchedQty} <= ${t.qty}`,
		),
		notNegative(T, t.marginPaise),
		notNegative(T, t.paidPaise),
		positive(T, t.qty),
		notNegative(T, t.replacingQty),
	],
);

export type OrderLine = typeof orderLines.$inferSelect;
export type NewOrderLine = typeof orderLines.$inferInsert;
