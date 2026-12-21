import { pgTable, uuid } from "drizzle-orm/pg-core";
import { link, timestamps } from "../helpers";
import { orders } from "./orders.table";
import { settlements } from "./settlements.table";

const T = "settlement_orders";

export const settlementOrders = pgTable(
	T,
	{
		orderId: uuid("order_id").primaryKey(),
		settlementId: uuid("settlement_id").notNull(),
		...timestamps(),
	},
	(t) => [
		link(`${T}_order_id_fkey`, [t.orderId], [orders.id]),
		link(`${T}_settlement_id_fkey`, [t.settlementId], [settlements.id]),
	],
);

export type SettlementOrder = typeof settlementOrders.$inferSelect;
export type NewSettlementOrder = typeof settlementOrders.$inferInsert;
