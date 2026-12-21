import { check, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { DOC_NUMBER, link, matches, paise, positive, timestamps, uuidId } from "../helpers";
import { invoiceLines } from "./invoiceLines.table";
import { refunds } from "./refunds.table";
import { states } from "./state.table";
import { sql } from "drizzle-orm";

const T = "credit_notes";

export const creditNotes = pgTable(
	T,
	{
		id: uuidId(),
		number: varchar("number", { length: 16 }).notNull().unique(),
		refundId: uuid("refund_id").notNull().unique(),
		invoiceId: uuid("invoice_id").notNull(),
		lineNo: integer("line_no").notNull(),
		issuedAt: timestamp("issued_at", { withTimezone: true }).notNull(),
		gstBp: integer("gst_bp").notNull(),
		placeOfSupply: varchar("place_of_supply", { length: 2 }).notNull(),
		totalPaise: paise("total_paise").notNull(),
		taxablePaise: paise("taxable_paise").notNull(),
		gstPaise: paise("gst_paise").notNull(),
		cgstPaise: paise("cgst_paise").notNull(),
		sgstPaise: paise("sgst_paise").notNull(),
		igstPaise: paise("igst_paise").notNull(),
		...timestamps(),
	},
	(t) => [
		link(
			`${T}_invoice_id_line_no_fkey`,
			[t.invoiceId, t.lineNo],
			[invoiceLines.invoiceId, invoiceLines.lineNo],
		),
		link(`${T}_place_of_supply_fkey`, [t.placeOfSupply], [states.code]),
		link(`${T}_refund_id_fkey`, [t.refundId], [refunds.id]),
		check(`${T}_check`, sql`${t.taxablePaise} + ${t.gstPaise} = ${t.totalPaise}`),
		check(
			`${T}_gst_split_check`,
			sql`${t.cgstPaise} + ${t.sgstPaise} + ${t.igstPaise} = ${t.gstPaise}
				AND (${t.igstPaise} = 0 OR (${t.cgstPaise} = 0 AND ${t.sgstPaise} = 0))
				AND LEAST(${t.cgstPaise}, ${t.sgstPaise}, ${t.igstPaise}) >= 0`,
		),
		matches(T, t.number, DOC_NUMBER),
		positive(T, t.totalPaise),
	],
);

export type CreditNote = typeof creditNotes.$inferSelect;
export type NewCreditNote = typeof creditNotes.$inferInsert;
