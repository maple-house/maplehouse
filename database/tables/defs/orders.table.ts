import { bigint, check, index, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { link, oneOf, paise, timestamps, uuidId } from "../helpers";
import {
	EARNINGS_STATUSES,
	EarningsStatus,
	ORDER_STATUSES,
	OrderStatus,
} from "@/constants/DATABASE";
import { customers } from "./customers.table";
import { directDocs } from "./directDocs.table";
import { partners } from "./partners.table";
import { payments } from "./payments.table";
import { proformas } from "./proformas.table";
import { requirements } from "./requirements.table";
import { sql } from "drizzle-orm";

const T = "orders";

export const orders = pgTable(
	T,
	{
		id: uuidId(),
		number: bigint("number", { mode: "bigint" }).notNull().generatedAlwaysAsIdentity().unique(),
		proformaId: uuid("proforma_id").unique(),
		requirementId: uuid("requirement_id").unique(),
		directId: uuid("direct_id").unique(),
		paymentId: uuid("payment_id").notNull().unique(),
		partnerId: uuid("partner_id"),
		customerId: uuid("customer_id").notNull(),
		totalPaise: paise("total_paise").notNull(),
		dealerTotal: paise("dealer_total").notNull(),
		earningsPaise: paise("earnings_paise").generatedAlwaysAs(
			sql.raw("total_paise - dealer_total"),
		),
		status: varchar("status", { length: 30 })
			.$type<OrderStatus>()
			.notNull()
			.default("confirmed"),
		earningsStatus: varchar("earnings_status", { length: 30 })
			.$type<EarningsStatus>()
			.notNull()
			.default("provisional"),
		confirmedAt: timestamp("confirmed_at", { withTimezone: true }).notNull(),
		...timestamps(),
	},
	(t) => [
		link(`${T}_customer_id_fkey`, [t.customerId], [customers.id]),
		link(`${T}_direct_id_fkey`, [t.directId], [directDocs.id]),
		link(`${T}_partner_id_fkey`, [t.partnerId], [partners.id]),
		link(`${T}_payment_id_fkey`, [t.paymentId], [payments.id]),
		link(`${T}_proforma_id_fkey`, [t.proformaId], [proformas.id]),
		link(`${T}_requirement_id_fkey`, [t.requirementId], [requirements.id]),
		check(
			`${T}_check`,
			sql`num_nonnulls(${t.proformaId}, ${t.requirementId}, ${t.partnerId}) = CASE WHEN ${t.directId} IS NULL THEN 3 ELSE 0 END`,
		),
		oneOf(T, t.earningsStatus, EARNINGS_STATUSES),
		oneOf(T, t.status, ORDER_STATUSES),
		index("orders_by_partner").on(t.partnerId, t.createdAt.desc().nullsFirst()),
	],
);

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
