import {
	bigint,
	check,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { bpRange, HSN, link, matches, notNegative, paise, positive, timestamps } from "../helpers";
import { invoices } from "./invoices.table";
import { orderLines } from "./orderLines.table";
import { sql } from "drizzle-orm";

const T = "invoice_lines";

export const invoiceLines = pgTable(
	T,
	{
		invoiceId: uuid("invoice_id").notNull(),
		orderId: uuid("order_id").notNull(),
		lineNo: integer("line_no").notNull(),
		orderLineId: bigint("order_line_id", { mode: "bigint" }).notNull().unique(),
		variantCopy: jsonb("variant_copy").notNull(),
		hsn: varchar("hsn", { length: 8 }).notNull(),
		gstBp: integer("gst_bp").notNull(),
		qty: integer("qty").notNull(),
		mrpPaise: paise("mrp_paise").notNull(),
		pricePaise: paise("price_paise").notNull(),
		amountPaise: paise("amount_paise").notNull(),
		taxablePaise: paise("taxable_paise").notNull(),
		gstPaise: paise("gst_paise").notNull(),
		cgstPaise: paise("cgst_paise").notNull(),
		sgstPaise: paise("sgst_paise").notNull(),
		igstPaise: paise("igst_paise").notNull(),
		...timestamps(),
	},
	(t) => [
		matches(T, t.hsn, HSN),
		primaryKey({ name: `${T}_pkey`, columns: [t.invoiceId, t.lineNo] }),
		link(
			`${T}_invoice_id_order_id_fkey`,
			[t.invoiceId, t.orderId],
			[invoices.id, invoices.orderId],
		),
		link(
			`${T}_order_id_order_line_id_fkey`,
			[t.orderId, t.orderLineId],
			[orderLines.orderId, orderLines.id],
		),
		check(
			`${T}_check`,
			sql`${t.amountPaise} = ${t.qty} * ${t.pricePaise} AND ${t.taxablePaise} + ${t.gstPaise} = ${t.amountPaise} AND ${t.pricePaise} <= ${t.mrpPaise}`,
		),
		bpRange(T, t.gstBp),
		notNegative(T, t.gstPaise),
		positive(T, t.pricePaise),
		positive(T, t.qty),
		check(
			`${T}_gst_split_check`,
			sql`${t.cgstPaise} + ${t.sgstPaise} + ${t.igstPaise} = ${t.gstPaise}
				AND (${t.igstPaise} = 0 OR (${t.cgstPaise} = 0 AND ${t.sgstPaise} = 0))
				AND LEAST(${t.cgstPaise}, ${t.sgstPaise}, ${t.igstPaise}) >= 0`,
		),
		index("invoice_lines_by_order").on(t.orderId),
	],
);

export type InvoiceLine = typeof invoiceLines.$inferSelect;
export type NewInvoiceLine = typeof invoiceLines.$inferInsert;
