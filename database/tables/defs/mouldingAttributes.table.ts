import { boolean, numeric, pgTable } from "drizzle-orm/pg-core";
import {
	attributeKeys,
	attributeRules,
	completeWhen,
	dimensionsColumn,
	dimensionsLink,
	finishColumn,
	finishLink,
	positive,
} from "../helpers";
import {
	areaOptions,
	materialOptions,
	profileShapeOptions,
	profileUseOptions,
	textureOptions,
} from "@/database/enums";
import { KIND } from "@/constants/KINDS";

const { id: KIND_ID, table: T } = KIND.moulding;

export const mouldingAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		dimensions: dimensionsColumn(),
		thicknessMm: numeric("thickness_mm"),
		finish: finishColumn(),
		material: materialOptions("material"),
		texture: textureOptions("texture"),
		profileShape: profileShapeOptions("profile_shape"),
		profileUse: profileUseOptions("profile_use"),
		useArea: areaOptions("use_area"),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(completeWhen(`num_nulls(dimensions, thickness_mm, finish) = 0`)),
	},
	(t) => [
		...attributeRules(T, "moulding_by_product", KIND_ID, t),
		dimensionsLink(T, t.dimensions),
		finishLink(T, t.finish),
		positive(T, t.thicknessMm),
	],
);

export type MouldingAttributes = typeof mouldingAttributes.$inferSelect;
export type NewMouldingAttributes = typeof mouldingAttributes.$inferInsert;
