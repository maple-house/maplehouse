import { check, pgTable, timestamp, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { link, timestamps, trimmed, uuidId } from "../helpers";
import { admins } from "./admins.table";
import { orders } from "./orders.table";
import { sql } from "drizzle-orm";

const T = "dispatches";

export const dispatches = pgTable(
	T,
	{
		id: uuidId(),
		orderId: uuid("order_id").notNull(),
		transporter: varchar("transporter", { length: 100 }),
		deliveredAt: timestamp("delivered_at", { withTimezone: true }),
		confirmedBy: uuid("confirmed_by"),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.transporter),
		unique(`${T}_order_id_id_key`).on(t.orderId, t.id),
		link(`${T}_confirmed_by_fkey`, [t.confirmedBy], [admins.id]),
		link(`${T}_order_id_fkey`, [t.orderId], [orders.id]),
		check(`${T}_check`, sql`${t.deliveredAt} IS NULL OR ${t.confirmedBy} IS NOT NULL`),
	],
);

export type Dispatch = typeof dispatches.$inferSelect;
export type NewDispatch = typeof dispatches.$inferInsert;
