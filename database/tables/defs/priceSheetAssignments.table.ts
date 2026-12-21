import { bigint, check, pgTable, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { link, runningId, timestamps } from "../helpers";
import { partners } from "./partners.table";
import { priceSheets } from "./priceSheets.table";
import { sql } from "drizzle-orm";

const T = "price_sheet_assignments";

export const priceSheetAssignments = pgTable(
	T,
	{
		id: runningId(),
		partnerId: uuid("partner_id").notNull(),
		sheetId: bigint("sheet_id", { mode: "bigint" }).notNull(),
		startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
		endedAt: timestamp("ended_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [
		link(`${T}_partner_id_fkey`, [t.partnerId], [partners.id]),
		link(`${T}_sheet_id_fkey`, [t.sheetId], [priceSheets.id]),
		check(`${T}_check`, sql`${t.endedAt} >= ${t.startedAt}`),
		uniqueIndex("one_sheet_per_partner")
			.on(t.partnerId)
			.where(sql`${t.endedAt} IS NULL`),
	],
);

export type PriceSheetAssignment = typeof priceSheetAssignments.$inferSelect;
export type NewPriceSheetAssignment = typeof priceSheetAssignments.$inferInsert;
