import { boolean, integer, numeric, pgTable, varchar } from "drizzle-orm/pg-core";
import {
	attributeKeys,
	attributeRules,
	colourRules,
	completeWhen,
	dimensionsColumn,
	dimensionsLink,
	finishColumn,
	finishLink,
	positive,
} from "../helpers";
import {
	colourFamilyOptions,
	lockTypeOptions,
	textureOptions,
	underlayOptions,
} from "@/database/enums";
import { KIND } from "@/constants/KINDS";

const { id: KIND_ID, table: T } = KIND.flooring;

export const flooringAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		dimensions: dimensionsColumn(),
		thicknessMm: numeric("thickness_mm"),
		finish: finishColumn(),
		colourFamily: colourFamilyOptions("colour_family"),
		texture: textureOptions("texture"),
		wearLayerMm: numeric("wear_layer_mm"),
		piecesPerPack: numeric("pieces_per_pack"),
		colourName: varchar("colour_name", { length: 100 }),
		colourHex: varchar("colour_hex", { length: 7 }),
		underlay: underlayOptions("underlay"),
		lockType: lockTypeOptions("lock_type"),
		coverageMm2: numeric("coverage_mm2"),
		warrantyMonths: integer("warranty_months"),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(
				completeWhen(
					`num_nulls(dimensions, thickness_mm, finish, colour_family, texture, wear_layer_mm, pieces_per_pack) = 0`,
				),
			),
	},
	(t) => [
		...attributeRules(T, "flooring_by_product", KIND_ID, t),
		dimensionsLink(T, t.dimensions),
		finishLink(T, t.finish),
		positive(T, t.thicknessMm),
		positive(T, t.wearLayerMm),
		positive(T, t.piecesPerPack),
		positive(T, t.coverageMm2),
		positive(T, t.warrantyMonths),
		...colourRules(T, t.colourName, t.colourHex),
	],
);

export type FlooringAttributes = typeof flooringAttributes.$inferSelect;
export type NewFlooringAttributes = typeof flooringAttributes.$inferInsert;
