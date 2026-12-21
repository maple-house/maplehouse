import { pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { addressRules, EMAIL, matches, MOBILE_IN, PHONE, requiredAddress, runningId, timestamps, trimmed } from "../helpers";

const T = "distributors";

export const distributors = pgTable(
	T,
	{
		id: runningId(),
		name: varchar("name", { length: 100 }).notNull(),
		companyName: varchar("company_name", { length: 200 }),
		email: varchar("email", { length: 254 }),
		salesContact: varchar("sales_contact", { length: 20 }),
		warehouseContact: varchar("warehouse_contact", { length: 20 }),
		...requiredAddress(),
		whatsapp: varchar("whatsapp", { length: 20 }).notNull(),
		archivedAt: timestamp("archived_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [
		...addressRules(T, t),
		trimmed(T, t.name),
		trimmed(T, t.companyName),
		matches(T, t.salesContact, PHONE),
		matches(T, t.warehouseContact, PHONE),
		matches(T, t.whatsapp, MOBILE_IN),
		matches(T, t.email, EMAIL),
	],
);

export type Distributor = typeof distributors.$inferSelect;
export type NewDistributor = typeof distributors.$inferInsert;
