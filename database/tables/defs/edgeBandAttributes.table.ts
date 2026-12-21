import { boolean, numeric, pgTable, varchar } from "drizzle-orm/pg-core";
import {
	attributeKeys,
	attributeRules,
	colourRules,
	completeWhen,
	finishColumn,
	finishLink,
	positive,
} from "../helpers";
import { colourFamilyOptions, materialOptions, textureOptions } from "@/database/enums";
import { KIND } from "@/constants/KINDS";

const { id: KIND_ID, table: T } = KIND.edge_band;

export const edgeBandAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		widthMm: numeric("width_mm"),
		thicknessMm: numeric("thickness_mm"),
		rollLengthMm: numeric("roll_length_mm"),
		finish: finishColumn(),
		colourFamily: colourFamilyOptions("colour_family"),
		texture: textureOptions("texture"),
		material: materialOptions("material"),
		preGlued: boolean("pre_glued"),
		colourName: varchar("colour_name", { length: 100 }),
		colourHex: varchar("colour_hex", { length: 7 }),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(
				completeWhen(
					`num_nulls(width_mm, thickness_mm, roll_length_mm, finish, colour_family, texture, material, pre_glued) = 0`,
				),
			),
	},
	(t) => [
		...attributeRules(T, "edge_band_by_product", KIND_ID, t),
		finishLink(T, t.finish),
		positive(T, t.widthMm),
		positive(T, t.thicknessMm),
		positive(T, t.rollLengthMm),
		...colourRules(T, t.colourName, t.colourHex),
	],
);

export type EdgeBandAttributes = typeof edgeBandAttributes.$inferSelect;
export type NewEdgeBandAttributes = typeof edgeBandAttributes.$inferInsert;
