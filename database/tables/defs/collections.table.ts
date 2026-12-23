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
import { brands } from "./brands.table";
import { link, timestamps } from "../helpers";

const T = "collections";

export const collections = pgTable(
	T,
	{
		id: bigint("id", { mode: "bigint" }).generatedAlwaysAsIdentity().primaryKey(),
		brandId: bigint("brand_id", { mode: "bigint" }).notNull(),
		name: varchar("name", { length: 100 }).notNull(),
		archivedAt: timestamp("archived_at", { withTimezone: true }),
		...timestamps(),
	},
	(t) => [
		unique(`${T}_id_brand_id_key`).on(t.id, t.brandId),
		link(`${T}_brand_id_fkey`, [t.brandId], [brands.id]),
		uniqueIndex("one_collection_name").on(t.brandId, sql`lower(${t.name})`),
		check(`${T}_name_trimmed`, sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
	],
);

export type Collection = typeof collections.$inferSelect;
export type NewCollection = typeof collections.$inferInsert;
