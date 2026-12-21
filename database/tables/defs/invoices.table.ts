import { check, jsonb, pgTable, timestamp, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { DOC_NUMBER, link, matches, paise, positive, timestamps, uuidId } from "../helpers";
import { orders } from "./orders.table";
import { payments } from "./payments.table";
import { states } from "./state.table";
import { sql } from "drizzle-orm";

const T = "invoices";

export const invoices = pgTable(
	T,
	{
		id: uuidId(),
		number: varchar("number", { length: 16 }).notNull().unique(),
		orderId: uuid("order_id").notNull().unique(),
		paymentId: uuid("payment_id").notNull().unique(),
		customerCopy: jsonb("customer_copy").notNull(),
		sellerCopy: jsonb("seller_copy").notNull(),
		sellerStateCode: varchar("seller_state_code", { length: 2 }).notNull(),
		placeOfSupply: varchar("place_of_supply", { length: 2 }).notNull(),
		issuedAt: timestamp("issued_at", { withTimezone: true }).notNull(),
		totalPaise: paise("total_paise").notNull(),
		taxablePaise: paise("taxable_paise").notNull(),
		gstPaise: paise("gst_paise").notNull(),
		cgstPaise: paise("cgst_paise").notNull(),
		sgstPaise: paise("sgst_paise").notNull(),
		igstPaise: paise("igst_paise").notNull(),
		...timestamps(),
	},
	(t) => [
		unique(`${T}_id_order_id_key`).on(t.id, t.orderId),
		link(`${T}_order_id_fkey`, [t.orderId], [orders.id]),
		link(`${T}_payment_id_fkey`, [t.paymentId], [payments.id]),
		link(`${T}_place_of_supply_fkey`, [t.placeOfSupply], [states.code]),
		link(`${T}_seller_state_code_fkey`, [t.sellerStateCode], [states.code]),
		check(`${T}_check`, sql`${t.taxablePaise} + ${t.gstPaise} = ${t.totalPaise}`),
		check(
			`${T}_gst_split_check`,
			sql`CASE WHEN ${t.sellerStateCode} = ${t.placeOfSupply}
				THEN ${t.igstPaise} = 0 AND ${t.cgstPaise} + ${t.sgstPaise} = ${t.gstPaise}
				ELSE ${t.cgstPaise} = 0 AND ${t.sgstPaise} = 0 AND ${t.igstPaise} = ${t.gstPaise} END`,
		),
		check(
			`${T}_gst_parts_check`,
			sql`LEAST(${t.cgstPaise}, ${t.sgstPaise}, ${t.igstPaise}) >= 0`,
		),
		matches(T, t.number, DOC_NUMBER),
		positive(T, t.totalPaise),
	],
);

export type Invoice = typeof invoices.$inferSelect;
export type NewInvoice = typeof invoices.$inferInsert;
