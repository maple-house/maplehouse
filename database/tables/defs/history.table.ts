import { index, jsonb, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { link, runningId } from "../helpers";
import { HistoryAction } from "@/constants/DATABASE";
import { accounts } from "./accounts.table";
import { partners } from "./partners.table";

const T = "history";

export const history = pgTable(
	T,
	{
		id: runningId(),
		at: timestamp("at", { withTimezone: true }).notNull(),
		actorId: uuid("actor_id"),
		actingFor: uuid("acting_for"),
		reason: varchar("reason", { length: 500 }),
		dbUser: varchar("db_user", { length: 63 }).notNull(),
		tableName: varchar("table_name", { length: 63 }).notNull(),
		action: varchar("action", { length: 30 }).$type<HistoryAction>().notNull(),
		before: jsonb("before"),
		after: jsonb("after"),
	},
	(t) => [
		link(`${T}_acting_for_fkey`, [t.actingFor], [partners.id]),
		link(`${T}_actor_id_fkey`, [t.actorId], [accounts.id]),
		index("history_by_table").on(t.tableName, t.at),
		index("history_by_time").on(t.at),
	],
);

export type HistoryEntry = typeof history.$inferSelect;
export type NewHistoryEntry = typeof history.$inferInsert;
