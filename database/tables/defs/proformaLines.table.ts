import {
	bigint,
	check,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { HSN, link, matches, positive, timestamps } from "../helpers";
import { distributors } from "./distributors.table";
import { proformas } from "./proformas.table";
import { productVariants } from "./productVariants.table";
import { sql } from "drizzle-orm";

const T = "proforma_lines";

export const proformaLines = pgTable(
	T,
	{
		proformaId: uuid("proforma_id").notNull(),
		lineNo: integer("line_no").notNull(),
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		variantCopy: jsonb("variant_copy").notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		qty: integer("qty").notNull(),
		mrpPaise: bigint("mrp_paise", { mode: "bigint" }).notNull(),
		dealerPaise: bigint("dealer_paise", { mode: "bigint" }).notNull(),
		dlpPaise: bigint("dlp_paise", { mode: "bigint" }).notNull(),
		pricePaise: bigint("price_paise", { mode: "bigint" }).notNull(),
		returnDays: integer("return_days").notNull(),
		gstBp: integer("gst_bp").notNull(),
		hsn: varchar("hsn", { length: 8 }).notNull(),
		...timestamps(),
	},
	(t) => [
		matches(T, t.hsn, HSN),
		primaryKey({ name: `${T}_pkey`, columns: [t.proformaId, t.lineNo] }),
		link(`${T}_distributor_id_fkey`, [t.distributorId], [distributors.id]),
		link(`${T}_proforma_id_fkey`, [t.proformaId], [proformas.id]),
		link(`${T}_variant_id_fkey`, [t.variantId], [productVariants.id]),
		check(
			`${T}_check`,
			sql`${t.dlpPaise} <= ${t.dealerPaise} AND ${t.dealerPaise} <= ${t.pricePaise} AND ${t.pricePaise} <= ${t.mrpPaise}`,
		),
		positive(T, t.qty),
	],
);

export type ProformaLine = typeof proformaLines.$inferSelect;
export type NewProformaLine = typeof proformaLines.$inferInsert;
