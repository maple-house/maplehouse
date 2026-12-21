import { bigint, check, pgTable, primaryKey, uuid, varchar } from "drizzle-orm/pg-core";
import { link, notNegative, oneOf, paise, timestamps } from "../helpers";
import { REMITTANCE_STATUSES, RemittanceStatus } from "@/constants/DATABASE";
import { distributors } from "./distributors.table";
import { orders } from "./orders.table";
import { sql } from "drizzle-orm";

const T = "distributor_remittances";

export const distributorRemittances = pgTable(
	T,
	{
		orderId: uuid("order_id").notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		expectedPaise: paise("expected_paise").notNull(),
		receivedPaise: paise("received_paise")
			.notNull()
			.default(sql`0`),
		status: varchar("status", { length: 30 })
			.$type<RemittanceStatus>()
			.notNull()
			.default("pending"),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: `${T}_pkey`, columns: [t.orderId, t.distributorId] }),
		link(`${T}_distributor_id_fkey`, [t.distributorId], [distributors.id]),
		link(`${T}_order_id_fkey`, [t.orderId], [orders.id]),
		check(
			`${T}_check`,
			sql`${t.status} NOT IN ('received', 'reconciled') OR ${t.receivedPaise} >= ${t.expectedPaise}`,
		),
		notNegative(T, t.expectedPaise),
		notNegative(T, t.receivedPaise),
		oneOf(T, t.status, REMITTANCE_STATUSES),
	],
);

export type DistributorRemittance = typeof distributorRemittances.$inferSelect;
export type NewDistributorRemittance = typeof distributorRemittances.$inferInsert;
