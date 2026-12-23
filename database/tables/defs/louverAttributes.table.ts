import {
	areaOptions,
	bendOptions,
	colourFamilyOptions,
	louverTypes,
	LouverTypes,
	materialOptions,
	profileOptions,
	textureOptions,
	waterResistanceOptions,
} from "@/database/enums";
import { boolean, numeric, pgTable, varchar } from "drizzle-orm/pg-core";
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
	requiredFor,
	usedOnly,
} from "../helpers";
import { KIND } from "@/constants/KINDS";

const { id: KIND_ID, table: T } = KIND.louver;
const WITH_TEXTURE = [
	"Charcoal Louvers",
	"Fluted Laminates",
	"Fluted PVC",
	"WPC Louvers",
] as const satisfies readonly LouverTypes[];
const FLEXI = ["Flexi Louvers"] as const satisfies readonly LouverTypes[];

export const louverAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		type: louverTypes("type"),
		dimensions: dimensionsColumn(),
		thicknessMm: numeric("thickness_mm"),
		finish: finishColumn(),
		colourFamily: colourFamilyOptions("colour_family"),
		texture: textureOptions("texture"),
		piecesPerPack: numeric("pieces_per_pack"),
		colourName: varchar("colour_name", { length: 100 }),
		colourHex: varchar("colour_hex", { length: 7 }),
		design: profileOptions("design"),
		bendOptions: bendOptions("bend_options"),
		useArea: areaOptions("use_area"),
		waterResistance: waterResistanceOptions("water_resistance"),
		coverageMm2: numeric("coverage_mm2"),
		material: materialOptions("material"),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(
				completeWhen(`type IS NOT NULL AND num_nulls(dimensions, thickness_mm, finish, colour_family, pieces_per_pack) = 0
                AND ${requiredFor("texture", WITH_TEXTURE)}`),
			),
	},
	(t) => [
		...attributeRules(T, "louver_by_product", KIND_ID, t),
		dimensionsLink(T, t.dimensions),
		finishLink(T, t.finish),
		positive(T, t.thicknessMm),
		positive(T, t.piecesPerPack),
		positive(T, t.coverageMm2),
		...colourRules(T, t.colourName, t.colourHex),
		usedOnly(T, t.texture, t.type, WITH_TEXTURE),
		usedOnly(T, t.material, t.type, FLEXI),
	],
);

export type LouverAttributes = typeof louverAttributes.$inferSelect;
export type NewLouverAttributes = typeof louverAttributes.$inferInsert;
