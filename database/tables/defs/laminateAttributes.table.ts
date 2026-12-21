import {
	areaOptions,
	backingOptions,
	bendOptions,
	colourFamilyOptions,
	fireRatingOptions,
	isStandardOptions,
	laminateTypes,
	LaminateTypes,
	materialOptions,
	specialFeatureOptions,
	textureOptions,
	veneerCutOptions,
	woodTypeOptions,
} from "@/database/enums";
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
	requiredFor,
	usedOnly,
} from "../helpers";
import { KIND } from "@/constants/KINDS";

const { id: KIND_ID, table: T } = KIND.laminate;
const VENEER = ["Veneer"] as const satisfies readonly LaminateTypes[];
const LAMINATES = [
	"Laminates (HPL)",
	"PVC Laminates",
	"Acrylic Laminates",
	"Inner Laminates",
	"Printed Laminates",
] as const satisfies readonly LaminateTypes[];
const WITH_TEXTURE = [
	"Veneer",
	"Laminates (HPL)",
	"PVC Laminates",
	"Inner Laminates",
	"Printed Laminates",
] as const satisfies readonly LaminateTypes[];

export const laminateAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		type: laminateTypes("type"),
		dimensions: dimensionsColumn(),
		thicknessMm: numeric("thickness_mm"),
		colourFamily: colourFamilyOptions("colour_family"),
		texture: textureOptions("texture"),
		colourName: varchar("colour_name", { length: 100 }),
		colourHex: varchar("colour_hex", { length: 7 }),
		woodType: woodTypeOptions("wood_type"),
		veneerCut: veneerCutOptions("veneer_cut"),
		backing: backingOptions("backing"),
		finish: finishColumn(),
		material: materialOptions("material"),
		useArea: areaOptions("use_area"),
		bendOptions: bendOptions("bend_options"),
		fireRatings: fireRatingOptions("fire_ratings").array(),
		specialFeatures: specialFeatureOptions("special_features").array(),
		isStandards: isStandardOptions("is_standards").array(),
		warrantyMonths: integer("warranty_months"),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(
				completeWhen(`type IS NOT NULL AND num_nulls(dimensions, thickness_mm, colour_family) = 0 AND ${requiredFor("texture", WITH_TEXTURE)}
                AND ${requiredFor("finish", LAMINATES)}
                AND ${requiredFor("material", LAMINATES)}`),
			),
	},
	(t) => [
		...attributeRules(T, "laminate_by_product", KIND_ID, t),
		dimensionsLink(T, t.dimensions),
		finishLink(T, t.finish),
		positive(T, t.thicknessMm),
		positive(T, t.warrantyMonths),
		...colourRules(T, t.colourName, t.colourHex),
		usedOnly(T, t.backing, t.type, VENEER),
		usedOnly(T, t.woodType, t.type, VENEER),
		usedOnly(T, t.veneerCut, t.type, VENEER),
		usedOnly(T, t.texture, t.type, WITH_TEXTURE),
		usedOnly(T, t.finish, t.type, LAMINATES),
		usedOnly(T, t.material, t.type, LAMINATES),
		usedOnly(T, t.useArea, t.type, LAMINATES),
		usedOnly(T, t.fireRatings, t.type, LAMINATES),
		usedOnly(T, t.specialFeatures, t.type, LAMINATES),
		usedOnly(T, t.isStandards, t.type, LAMINATES),
		usedOnly(T, t.warrantyMonths, t.type, LAMINATES),
	],
);

export type LaminateAttributes = typeof laminateAttributes.$inferSelect;
export type NewLaminateAttributes = typeof laminateAttributes.$inferInsert;
