import {
	bigint,
	boolean,
	check,
	index,
	integer,
	jsonb,
	pgTable,
	varchar,
} from "drizzle-orm/pg-core";
import { bpRange, link, matches, paise, runningId, timestamps, trimmed } from "../helpers";
import { priceSheetVersions } from "./priceSheetVersions.table";
import { sql } from "drizzle-orm";

const T = "price_rules";

export const priceRules = pgTable(
	T,
	{
		id: runningId(),
		versionId: bigint("version_id", { mode: "bigint" }).notNull(),
		attributeTable: varchar("attribute_table", { length: 70 }).notNull(),
		attributeColumn: varchar("attribute_column", { length: 70 }).notNull(),
		operator: varchar("operator", { length: 30 }).notNull(),
		matchValue: jsonb("match_value").notNull(),
		caseSensitive: boolean("case_sensitive").notNull().default(false),
		fixedPaise: paise("fixed_paise"),
		dlpBp: integer("dlp_bp"),
		marginBp: integer("margin_bp"),
		...timestamps(),
	},
	(t) => [
		matches(T, t.attributeTable, "^[a-z_]+$"),
		matches(T, t.attributeColumn, "^[a-z_]+$"),
		trimmed(T, t.operator),
		link(`${T}_version_id_fkey`, [t.versionId], [priceSheetVersions.id]),
		check(`${T}_check`, sql`num_nonnulls(${t.fixedPaise}, ${t.dlpBp}, ${t.marginBp}) = 1`),
		check(`${T}_dlp_bp_check`, sql`${t.dlpBp} >= 0`),
		check(`${T}_fixed_paise_check`, sql`${t.fixedPaise} >= 0`),
		bpRange(T, t.marginBp),
		index("rules_by_version").on(t.versionId),
	],
);

export type PriceRule = typeof priceRules.$inferSelect;
export type NewPriceRule = typeof priceRules.$inferInsert;
