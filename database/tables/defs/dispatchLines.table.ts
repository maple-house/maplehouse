import { bigint, integer, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { link, positive, timestamps } from "../helpers";
import { dispatches } from "./dispatches.table";
import { orderLines } from "./orderLines.table";

const T = "dispatch_lines";

export const dispatchLines = pgTable(
	T,
	{
		orderId: uuid("order_id").notNull(),
		dispatchId: uuid("dispatch_id").notNull(),
		orderLineId: bigint("order_line_id", { mode: "bigint" }).notNull(),
		qty: integer("qty").notNull(),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: `${T}_pkey`, columns: [t.dispatchId, t.orderLineId] }),
		link(
			`${T}_order_id_dispatch_id_fkey`,
			[t.orderId, t.dispatchId],
			[dispatches.orderId, dispatches.id],
		),
		link(
			`${T}_order_id_order_line_id_fkey`,
			[t.orderId, t.orderLineId],
			[orderLines.orderId, orderLines.id],
		),
		positive(T, t.qty),
	],
);

export type DispatchLine = typeof dispatchLines.$inferSelect;
export type NewDispatchLine = typeof dispatchLines.$inferInsert;
