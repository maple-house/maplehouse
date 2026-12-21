import { pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { nameOnce, runningId, timestamps, trimmed } from "../helpers";

const T = "price_sheets";

export const priceSheets = pgTable(
	T,
	{
		id: runningId(),
		name: varchar("name", { length: 100 }).notNull(),
		archivedAt: timestamp("archived_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [trimmed(T, t.name), nameOnce(T, t.name)],
);

export type PriceSheet = typeof priceSheets.$inferSelect;
export type NewPriceSheet = typeof priceSheets.$inferInsert;
