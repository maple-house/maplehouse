import { bigint, index, integer, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { link, positive, timestamps, uuidId } from "../helpers";
import { admins } from "./admins.table";
import { orderLines } from "./orderLines.table";

const T = "order_returns";

export const orderReturns = pgTable(
	T,
	{
		id: uuidId(),
		orderLineId: bigint("order_line_id", { mode: "bigint" }).notNull(),
		requestKey: uuid("request_key").notNull().unique(),
		qty: integer("qty").notNull(),
		returnedBy: uuid("returned_by").notNull(),
		returnedAt: timestamp("returned_at", { withTimezone: true }).notNull(),
		...timestamps(),
	},
	(t) => [
		link(`${T}_order_line_id_fkey`, [t.orderLineId], [orderLines.id]),
		link(`${T}_returned_by_fkey`, [t.returnedBy], [admins.id]),
		positive(T, t.qty),
		index("returns_by_line").on(t.orderLineId),
	],
);

export type OrderReturn = typeof orderReturns.$inferSelect;
export type NewOrderReturn = typeof orderReturns.$inferInsert;
