import { pgTable, uuid, varchar } from "drizzle-orm/pg-core";
import { link, notBlank, oneOf, timestamps, uuidId } from "../helpers";
import { ORDER_CHANGE_REQUEST_STATUSES, OrderChangeRequestStatus } from "@/constants/DATABASE";
import { accounts } from "./accounts.table";
import { orders } from "./orders.table";

const T = "order_change_requests";

export const orderChangeRequests = pgTable(
	T,
	{
		id: uuidId(),
		orderId: uuid("order_id").notNull(),
		requestedBy: uuid("requested_by").notNull(),
		reason: varchar("reason", { length: 500 }).notNull(),
		status: varchar("status", { length: 30 })
			.$type<OrderChangeRequestStatus>()
			.notNull()
			.default("open"),
		...timestamps(),
	},
	(t) => [
		link(`${T}_order_id_fkey`, [t.orderId], [orders.id]),
		link(`${T}_requested_by_fkey`, [t.requestedBy], [accounts.id]),
		notBlank(T, t.reason),
		oneOf(T, t.status, ORDER_CHANGE_REQUEST_STATUSES),
	],
);

export type OrderChangeRequest = typeof orderChangeRequests.$inferSelect;
export type NewOrderChangeRequest = typeof orderChangeRequests.$inferInsert;
