import {
	bigint,
	check,
	integer,
	pgTable,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { link, oneOf, runningId, timestamps } from "../helpers";
import { PRICE_SHEET_VERSIONS_STATUSES, PriceSheetVersionsStatus } from "@/constants/DATABASE";
import { admins } from "./admins.table";
import { priceSheets } from "./priceSheets.table";
import { sql } from "drizzle-orm";

const T = "price_sheet_versions";

export const priceSheetVersions = pgTable(
	T,
	{
		id: runningId(),
		sheetId: bigint("sheet_id", { mode: "bigint" }).notNull(),
		version: integer("version").notNull(),
		status: varchar("status", { length: 20 })
			.$type<PriceSheetVersionsStatus>()
			.notNull()
			.default("draft"),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		publishedBy: uuid("published_by"),
		...timestamps(),
	},
	(t) => [
		unique("price_sheet_versions_sheet_id_version_key").on(t.sheetId, t.version),
		unique("price_sheet_versions_id_sheet_id_key").on(t.id, t.sheetId),
		link(`${T}_published_by_fkey`, [t.publishedBy], [admins.id]),
		link(`${T}_sheet_id_fkey`, [t.sheetId], [priceSheets.id]),
		check(
			`${T}_check`,
			sql`${t.status} NOT IN ('published', 'superseded') OR (${t.publishedAt} IS NOT NULL AND ${t.publishedBy} IS NOT NULL)`,
		),
		oneOf(T, t.status, PRICE_SHEET_VERSIONS_STATUSES),
		uniqueIndex("one_draft")
			.on(t.sheetId)
			.where(sql`${t.status} = 'draft'`),
		uniqueIndex("one_published")
			.on(t.sheetId)
			.where(sql`${t.status} = 'published'`),
	],
);

export type PriceSheetVersion = typeof priceSheetVersions.$inferSelect;
export type NewPriceSheetVersion = typeof priceSheetVersions.$inferInsert;
