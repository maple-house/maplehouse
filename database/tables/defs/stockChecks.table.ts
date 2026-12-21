import { check, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { link, oneOf, timestamps, uuidId } from "../helpers";
import { STOCK_CHECK_STATUSES, StockCheckStatus } from "@/constants/DATABASE";
import { requirements } from "./requirements.table";
import { sql } from "drizzle-orm";

const T = "stock_checks";

export const stockChecks = pgTable(
	T,
	{
		id: uuidId(),
		requirementsId: uuid("requirement_id").notNull(),
		status: varchar("status", { length: 30 })
			.notNull()
			.$type<StockCheckStatus>()
			.default("waiting"),
		startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
		answeredAt: timestamp("answered_at", { withTimezone: true }),
		validUntil: timestamp("valid_until", { withTimezone: true }),
		acceptedAt: timestamp("accepted_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [
		link(`${T}_requirement_id_fkey`, [t.requirementsId], [requirements.id]),
		check(`${T}_check`, sql`${t.validUntil} = ${t.answeredAt} + INTERVAL '30 minutes'`),
		check(
			`${T}_check1`,
			sql`${t.acceptedAt} IS NULL OR (${t.answeredAt} IS NOT NULL AND ${t.acceptedAt} >= ${t.answeredAt})`,
		),
		oneOf(T, t.status, STOCK_CHECK_STATUSES),
		index("checks_by_requirement").on(t.requirementsId),
		uniqueIndex("one_live_check")
			.on(t.requirementsId)
			.where(sql`${t.status} <> 'void'`),
	],
);

export type StockCheck = typeof stockChecks.$inferSelect;
export type NewStockCheck = typeof stockChecks.$inferInsert;
