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
import { directDocs } from "./directDocs.table";
import { distributorRatesDLP } from "./distributorRatesDLP.table";
import { productVariants } from "./productVariants.table";
import { sql } from "drizzle-orm";

const T = "direct_lines";

export const directLines = pgTable(
	T,
	{
		docId: uuid("doc_id").notNull(),
		lineNo: integer("line_no").notNull(),
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		distributorId: bigint("distributor_id", { mode: "bigint" }).notNull(),
		qty: integer("qty").notNull(),
		pricePaise: bigint("price_paise", { mode: "bigint" }).notNull(),
		mrpPaise: bigint("mrp_paise", { mode: "bigint" }),
		dlpPaise: bigint("dlp_paise", { mode: "bigint" }),
		variantCopy: jsonb("variant_copy"),
		returnDays: integer("return_days"),
		gstBp: integer("gst_bp"),
		hsn: varchar("hsn", { length: 8 }),
		...timestamps(),
	},
	(t) => [
		matches(T, t.hsn, HSN),
		primaryKey({ name: `${T}_pkey`, columns: [t.docId, t.lineNo] }),
		link(
			`${T}_variant_id_distributor_id_fkey`,
			[t.variantId, t.distributorId],
			[distributorRatesDLP.variantId, distributorRatesDLP.distributorId],
		),
		link(`${T}_doc_id_fkey`, [t.docId], [directDocs.id]),
		link(`${T}_variant_id_fkey`, [t.variantId], [productVariants.id]),
		check(
			`${T}_check`,
			sql`${t.dlpPaise} <= ${t.pricePaise} AND ${t.pricePaise} <= ${t.mrpPaise}`,
		),
		positive(T, t.pricePaise),
		positive(T, t.qty),
	],
);

export type DirectLine = typeof directLines.$inferSelect;
export type NewDirectLine = typeof directLines.$inferInsert;
