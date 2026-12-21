import { pgTable, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { addressRules, GSTIN, link, matches, MOBILE_IN, optionalAddress, timestamps, trimmed, uuidId } from "../helpers";
import { partners } from "./partners.table";

const T = "customers";

export const customers = pgTable(
	T,
	{
		id: uuidId(),
		partnerId: uuid("partner_id"),
		name: varchar("name", { length: 100 }).notNull(),
		mobile: varchar("mobile", { length: 13 }),
		...optionalAddress(),
		gstin: varchar("gstin", { length: 15 }),
		...timestamps(),
	},
	(t) => [
		link(`${T}_partner_id_fkey`, [t.partnerId], [partners.id]),
		...addressRules(T, t),
		trimmed(T, t.name),
		matches("customers", t.gstin, GSTIN),
		matches("customers", t.mobile, MOBILE_IN),
		unique("one_customer_mobile").on(t.partnerId, t.mobile).nullsNotDistinct(),
	],
);

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
