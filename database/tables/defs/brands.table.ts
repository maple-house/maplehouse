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
import { addressRules, optionalAddress } from "../helpers";

export const brands = pgTable(
	"brands",
	{
		id: bigint("id", { mode: "bigint" }).primaryKey().generatedAlwaysAsIdentity(),
		name: varchar("name", { length: 100 }).notNull(),
		...optionalAddress(),
		salesContact: varchar("sales_contact", { length: 20 }),
		warehouseContact: varchar("warehouse_contact", { length: 20 }),
		archivedAt: timestamp("archived_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		check(
			"brands_sales_contact_format_check",
			sql`${t.salesContact} ~ '^[+][1-9][0-9]{6,14}$'`,
		),
		check(
			"brands_warehouse_contact_format_check",
			sql`${t.warehouseContact} ~ '^[+][1-9][0-9]{6,14}$'`,
		),
		unique("brands_id_name_key").on(t.id, t.name),
		...addressRules("brands", t),
		uniqueIndex("brands_name_once").on(sql`lower(${t.name})`),
		check("brands_name_trimmed", sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
	],
);

export type Brand = typeof brands.$inferSelect;
export type NewBrand = typeof brands.$inferInsert;
