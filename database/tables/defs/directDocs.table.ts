import {
	bigint,
	check,
	jsonb,
	pgTable,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { link, notBlank, oneOf, quoted, timestamps, uuidId } from "../helpers";
import {
	DIRECT_DOC_KINDS,
	DIRECT_DOC_STATUSES,
	DirectDocKind,
	DirectDocStatus,
} from "@/constants/DATABASE";
import { admins } from "./admins.table";
import { customers } from "./customers.table";
import { sql } from "drizzle-orm";

const T = "direct_docs";

export const directDocs = pgTable(
	T,
	{
		id: uuidId(),
		number: bigint("number", { mode: "bigint" }).notNull().generatedAlwaysAsIdentity().unique(),
		kind: varchar("kind", { length: 30 }).$type<DirectDocKind>().notNull(),
		status: varchar("status", { length: 30 })
			.$type<DirectDocStatus>()
			.notNull()
			.default("draft"),
		customerId: uuid("customer_id").notNull(),
		customerCopy: jsonb("customer_copy"),
		revises: uuid("revises"),
		quotationId: uuid("quotation_id"),
		stockNote: varchar("stock_note", { length: 500 }),
		totalPaise: bigint("total_paise", { mode: "bigint" }),
		fixedAt: timestamp("fixed_at", { withTimezone: true }),
		expiresAt: timestamp("expires_at", { withTimezone: true }),
		createdBy: uuid("created_by").notNull(),
		...timestamps(),
	},
	(t) => [
		notBlank(T, t.stockNote),
		link(`${T}_created_by_fkey`, [t.createdBy], [admins.id]),
		link(`${T}_customer_id_fkey`, [t.customerId], [customers.id]),
		link(`${T}_quotation_id_fkey`, [t.quotationId], [t.id]),
		link(`${T}_revises_fkey`, [t.revises], [t.id]),
		check(
			`${T}_check`,
			sql`(${t.kind} = 'quotation' AND ${t.status} IN (${sql.raw(quoted(DIRECT_DOC_STATUSES.quotation))}))
				OR (${t.kind} = 'sale' AND ${t.status} IN (${sql.raw(quoted(DIRECT_DOC_STATUSES.sale))}))`,
		),
		check(
			`${T}_check1`,
			sql`${t.status} NOT IN ('sent', 'ready') OR num_nulls(${t.totalPaise}, ${t.fixedAt}, ${t.customerCopy}) = 0`,
		),
		check(`${T}_check2`, sql`${t.status} <> 'sent' OR ${t.expiresAt} IS NOT NULL`),
		oneOf(T, t.kind, DIRECT_DOC_KINDS),
		uniqueIndex("one_new_version")
			.on(t.revises)
			.where(sql`${t.status} <> 'cancelled'`),
		uniqueIndex("one_sale_per_quotation")
			.on(t.quotationId)
			.where(sql`${t.status} <> 'cancelled'`),
	],
);

export type DirectDoc = typeof directDocs.$inferSelect;
export type NewDirectDoc = typeof directDocs.$inferInsert;
