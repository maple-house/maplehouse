import { sql } from "drizzle-orm";
import {
	bigint,
	check,
	foreignKey,
	pgTable,
	timestamp,
	unique,
	uniqueIndex,
	varchar,
} from "drizzle-orm/pg-core";
import { brands } from "./brands.table";

export const collections = pgTable(
	"collections",
	{
		id: bigint("id", { mode: "bigint" }).generatedAlwaysAsIdentity().primaryKey(),
		brandId: bigint("brand_id", { mode: "bigint" }).notNull(),
		name: varchar("name", { length: 100 }).notNull(),
		archivedAt: timestamp("archived_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
	},
	(t) => [
		unique("collections_id_brand_id_key").on(t.id, t.brandId),
		foreignKey({
			name: "collections_brand_id_fkey",
			columns: [t.brandId],
			foreignColumns: [brands.id],
		})
			.onUpdate("restrict")
			.onDelete("restrict"),
		uniqueIndex("one_collection_name").on(t.brandId, sql`lower(${t.name})`),
		check("collections_name_trimmed", sql`${t.name} = btrim(${t.name}) AND ${t.name} <> ''`),
	],
);

export type Collection = typeof collections.$inferSelect;
export type NewCollection = typeof collections.$inferInsert;
