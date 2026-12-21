import { pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { link, oneOf, timestamps, trimmed, uuidId } from "../helpers";
import { SETTLEMENT_METHODS, SettlementMethod } from "@/constants/DATABASE";
import { partners } from "./partners.table";

const T = "settlements";

export const settlements = pgTable(
	T,
	{
		id: uuidId(),
		partnerId: uuid("partner_id").notNull(),
		method: varchar("method", { length: 30 }).$type<SettlementMethod>().notNull(),
		reference: varchar("reference", { length: 50 }),
		paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.reference),
		link(`${T}_partner_id_fkey`, [t.partnerId], [partners.id]),
		oneOf(T, t.method, SETTLEMENT_METHODS),
	],
);

export type Settlement = typeof settlements.$inferSelect;
export type NewSettlement = typeof settlements.$inferInsert;
