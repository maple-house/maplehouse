import {
	bigint,
	check,
	index,
	integer,
	pgTable,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { link, notBlank, oneOf, positive, timestamps, uuidId } from "../helpers";
import { ORDER_REPLACEMENT_STATUSES, OrderReplacementStatus } from "@/constants/DATABASE";
import { admins } from "./admins.table";
import { orderLines } from "./orderLines.table";
import { sql } from "drizzle-orm";

const T = "order_replacements";

export const orderReplacements = pgTable(
	T,
	{
		id: uuidId(),
		orderLineId: bigint("order_line_id", { mode: "bigint" }).notNull(),
		requestKey: uuid("request_key").notNull().unique(),
		qty: integer("qty").notNull(),
		reason: varchar("reason", { length: 500 }).notNull(),
		status: varchar("status", { length: 30 })
			.$type<OrderReplacementStatus>()
			.notNull()
			.default("open"),
		madeBy: uuid("made_by").notNull(),
		doneBy: uuid("done_by"),
		doneAt: timestamp("done_at", { withTimezone: true }),
		cancelReason: varchar("cancel_reason", { length: 500 }),
		...timestamps(),
	},
	(t) => [
		notBlank(T, t.cancelReason),
		link(`${T}_done_by_fkey`, [t.doneBy], [admins.id]),
		link(`${T}_made_by_fkey`, [t.madeBy], [admins.id]),
		link(`${T}_order_line_id_fkey`, [t.orderLineId], [orderLines.id]),
		check(`${T}_check`, sql`(${t.status} = 'open') = (${t.doneAt} IS NULL)`),
		positive(T, t.qty),
		notBlank(T, t.reason),
		oneOf(T, t.status, ORDER_REPLACEMENT_STATUSES),
		index("replacements_by_line").on(t.orderLineId),
	],
);

export type OrderReplacement = typeof orderReplacements.$inferSelect;
export type NewOrderReplacement = typeof orderReplacements.$inferInsert;
