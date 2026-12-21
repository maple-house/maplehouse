import {
	bigint,
	check,
	index,
	pgTable,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { link, notBlank, oneOf, positive, timestamps, trimmed, uuidId } from "../helpers";
import {
	PAYMENT_COLLECTORS,
	PAYMENT_METHODS,
	PAYMENT_STATUSES,
	PaymentCollector,
	PaymentMethod,
	PaymentStatus,
} from "@/constants/DATABASE";
import { accounts } from "./accounts.table";
import { admins } from "./admins.table";
import { directDocs } from "./directDocs.table";
import { files } from "./files.table";
import { proformas } from "./proformas.table";
import { sql } from "drizzle-orm";

const T = "payments";

export const payments = pgTable(
	T,
	{
		id: uuidId(),
		requestKey: uuid("request_key").notNull().unique(),
		proformaId: uuid("proforma_id"),
		directId: uuid("direct_id"),
		amountPaise: bigint("amount_paise", { mode: "bigint" }).notNull(),
		method: varchar("method", { length: 30 }).$type<PaymentMethod>().notNull(),
		collectedBy: varchar("collected_by", { length: 100 })
			.$type<PaymentCollector>()
			.notNull()
			.default("maple_house"),
		reference: varchar("reference", { length: 50 }),
		receiptFileId: uuid("receipt_file_id"),
		status: varchar("status", { length: 30 }).$type<PaymentStatus>().notNull(),
		reviewReason: varchar("review_reason", { length: 500 }),
		markedBy: uuid("marked_by").notNull(),
		markedAt: timestamp("marked_at", { withTimezone: true }).notNull(),
		decidedBy: uuid("decided_by"),
		decidedAt: timestamp("decided_at", { withTimezone: true }),
		decisionReason: varchar("decision_reason", { length: 500 }),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.reference),
		notBlank(T, t.reviewReason),
		notBlank(T, t.decisionReason),
		link(`${T}_decided_by_fkey`, [t.decidedBy], [admins.id]),
		link(`${T}_direct_id_fkey`, [t.directId], [directDocs.id]),
		link(`${T}_marked_by_fkey`, [t.markedBy], [accounts.id]),
		link(`${T}_proforma_id_fkey`, [t.proformaId], [proformas.id]),
		link(`${T}_receipt_file_id_fkey`, [t.receiptFileId], [files.id]),
		positive(T, t.amountPaise),
		check(`${T}_check`, sql`num_nonnulls(${t.proformaId}, ${t.directId}) = 1`),
		check(
			`${T}_check1`,
			sql`${t.status} NOT IN ('verified', 'closed') OR num_nulls(${t.decidedBy}, ${t.decidedAt}) = 0`,
		),
		oneOf(T, t.collectedBy, PAYMENT_COLLECTORS),
		oneOf(T, t.method, PAYMENT_METHODS),
		oneOf(T, t.status, PAYMENT_STATUSES),
		uniqueIndex("one_live_direct_payment")
			.on(t.directId)
			.where(sql`${t.status} <> 'closed'`),
		uniqueIndex("one_live_payment")
			.on(t.proformaId)
			.where(sql`${t.status} <> 'closed'`),
		index("payments_by_proforma").on(t.proformaId),
	],
);

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
