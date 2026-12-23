import { sql } from "drizzle-orm";
import {
	bigint,
	check,
	pgTable,
	timestamp,
	unique,
	uniqueIndex,
	varchar,
} from "drizzle-orm/pg-core";
import { addressRules, optionalAddress, timestamps } from "../helpers";

const T = "brands";

export const brands = pgTable(
	T,
	{
		id: bigint("id", { mode: "bigint" }).primaryKey().generatedAlwaysAsIdentity(),
		name: varchar("name", { length: 100 }).notNull(),
		...optionalAddress(),
		salesContact: varchar("sales_contact", { length: 20 }),
		warehouseContact: varchar("warehouse_contact", { length: 20 }),
		archivedAt: timestamp("archived_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [
		check(`${T}_sales_contact_format_check`, sql`${t.salesContact} ~ '^[+][1-9][0-9]{6,14}$'`),
		check(
			`${T}_warehouse_contact_format_check`,
			sql`${t.warehouseContact} ~ '^[+][1-9][0-9]{6,14}$'`,
		),
		unique(`${T}_id_name_key`).on(t.id, t.name),
		...addressRules("brands", t),
		uniqueIndex(`${T}_name_once`).on(sql`lower(${t.name})`),
		check(`${T}_name_trimmed`, sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
	],
);

export type Brand = typeof brands.$inferSelect;
export type NewBrand = typeof brands.$inferInsert;
