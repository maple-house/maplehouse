import { boolean, numeric, pgTable } from "drizzle-orm/pg-core";
import { attributeKeys, attributeRules, completeWhen, positive } from "../helpers";
import {
	adhesiveTypeOptions,
	isStandardOptions,
	packSizeOptions,
	waterResistanceOptions,
} from "@/database/enums";
import { KIND } from "@/constants/KINDS";

const { id: KIND_ID, table: T } = KIND.adhesive;

export const adhesiveAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		packSize: packSizeOptions("pack_size"),
		adhesiveType: adhesiveTypeOptions("adhesive_type"),
		waterResistance: waterResistanceOptions("water_resistance"),
		coverageMm2: numeric("coverage_mm2"),
		shelfLifeMonths: numeric("shelf_life_months"),
		isStandards: isStandardOptions("is_standards").array(),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(completeWhen(`pack_size IS NOT NULL`)),
	},
	(t) => [
		...attributeRules(T, "adhesive_by_product", KIND_ID, t),
		positive(T, t.coverageMm2),
		positive(T, t.shelfLifeMonths),
	],
);

export type AdhesiveAttributes = typeof adhesiveAttributes.$inferSelect;
export type NewAdhesiveAttributes = typeof adhesiveAttributes.$inferInsert;
