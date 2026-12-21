import { bigint, check, index, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { link, notBlank, oneOf, paise, positive, timestamps, trimmed, uuidId } from "../helpers";
import { REFUND_STATUSES, RefundStatus } from "@/constants/DATABASE";
import { admins } from "./admins.table";
import { orderLines } from "./orderLines.table";
import { payments } from "./payments.table";
import { sql } from "drizzle-orm";

const T = "refunds";

export const refunds = pgTable(
	T,
	{
		id: uuidId(),
		paymentId: uuid("payment_id").notNull(),
		orderLineId: bigint("order_line_id", { mode: "bigint" }),
		amountPaise: paise("amount_paise").notNull(),
		status: varchar("status", { length: 30 })
			.$type<RefundStatus>()
			.notNull()
			.default("scheduled"),
		transactionId: varchar("transaction_id", { length: 50 }),
		remark: varchar("remark", { length: 500 }),
		refundedAt: timestamp("refunded_at", { withTimezone: true }),
		refundedBy: uuid("refunded_by"),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.transactionId),
		notBlank(T, t.remark),
		link(`${T}_order_line_id_fkey`, [t.orderLineId], [orderLines.id]),
		link(`${T}_payment_id_fkey`, [t.paymentId], [payments.id]),
		link(`${T}_refunded_by_fkey`, [t.refundedBy], [admins.id]),
		positive(T, t.amountPaise),
		check(
			`${T}_check`,
			sql`${t.status} <> 'refunded' OR (${t.refundedBy} IS NOT NULL AND num_nonnulls(${t.transactionId}, ${t.remark}) > 0)`,
		),
		oneOf(T, t.status, REFUND_STATUSES),
		index("refunds_by_line").on(t.orderLineId),
		index("refunds_by_payment").on(t.paymentId),
	],
);

export type Refund = typeof refunds.$inferSelect;
export type NewRefund = typeof refunds.$inferInsert;
