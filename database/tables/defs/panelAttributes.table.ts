import {
	areaOptions,
	backingOptions,
	bendOptions,
	colourFamilyOptions,
	decoratedSidesOptions,
	fireRatingOptions,
	isStandardOptions,
	materialOptions,
	panelTypes,
	PanelTypes,
	specialFeatureOptions,
	textureOptions,
	waterResistanceOptions,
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

const { id: KIND_ID, table: T } = KIND.panel;
const SURFACES = [
	"Charcoal Paneling",
	"Textured PVC",
	"Stone Veneers",
	"PU Stone",
	"Clay Sheet",
	"3D MDF",
	"Clads",
] as const satisfies readonly PanelTypes[];
const WITH_FINISH = [
	"Charcoal Paneling",
	"Textured PVC",
	"3D MDF",
	"Mosaics",
	"Clads",
] as const satisfies readonly PanelTypes[];
const STONE = ["Stone Veneers"] as const satisfies readonly PanelTypes[];
const MOSAICS = ["Mosaics"] as const satisfies readonly PanelTypes[];
const CLADS = ["Clads"] as const satisfies readonly PanelTypes[];
const MOSAICS_CLADS = ["Mosaics", "Clads"] as const satisfies readonly PanelTypes[];

export const panelAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		type: panelTypes("type"),
		dimensions: dimensionsColumn(),
		thicknessMm: numeric("thickness_mm"),
		finish: finishColumn(),
		colourFamily: colourFamilyOptions("colour_family"),
		texture: textureOptions("texture"),
		colourName: varchar("colour_name", { length: 100 }),
		colourHex: varchar("colour_hex", { length: 7 }),
		useArea: areaOptions("use_area"),
		fireRatings: fireRatingOptions("fire_ratings").array(),
		waterResistance: waterResistanceOptions("water_resistance"),
		backing: backingOptions("backing"),
		piecesPerPack: numeric("pieces_per_pack"),
		material: materialOptions("material"),
		coverageMm2: numeric("coverage_mm2"),
		bendOptions: bendOptions("bend_options"),
		decoratedSides: decoratedSidesOptions("decorated_sides"),
		specialFeatures: specialFeatureOptions("special_features").array(),
		isStandards: isStandardOptions("is_standards").array(),
		warrantyMonths: integer("warranty_months"),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(
				completeWhen(
					`type IS NOT NULL AND num_nulls(dimensions, thickness_mm, colour_family) = 0
					AND ${requiredFor("finish", WITH_FINISH)}
					AND ${requiredFor("texture", SURFACES)}
					AND ${requiredFor("backing", STONE)}
					AND ${requiredFor("pieces_per_pack", MOSAICS)}
					AND ${requiredFor("decorated_sides", CLADS)}`,
				),
			),
	},
	(t) => [
		...attributeRules(T, "panel_by_product", KIND_ID, t),
		dimensionsLink(T, t.dimensions),
		finishLink(T, t.finish),
		positive(T, t.thicknessMm),
		positive(T, t.piecesPerPack),
		positive(T, t.coverageMm2),
		positive(T, t.warrantyMonths),
		...colourRules(T, t.colourName, t.colourHex),
		usedOnly(T, t.finish, t.type, WITH_FINISH),
		usedOnly(T, t.texture, t.type, SURFACES),
		usedOnly(T, t.fireRatings, t.type, SURFACES),
		usedOnly(T, t.waterResistance, t.type, SURFACES),
		usedOnly(T, t.backing, t.type, STONE),
		usedOnly(T, t.piecesPerPack, t.type, MOSAICS),
		usedOnly(T, t.coverageMm2, t.type, MOSAICS),
		usedOnly(T, t.material, t.type, MOSAICS_CLADS),
		usedOnly(T, t.decoratedSides, t.type, CLADS),
		usedOnly(T, t.specialFeatures, t.type, CLADS),
		usedOnly(T, t.isStandards, t.type, CLADS),
		usedOnly(T, t.warrantyMonths, t.type, CLADS),
	],
);

export type PanelAttributes = typeof panelAttributes.$inferSelect;
export type NewPanelAttributes = typeof panelAttributes.$inferInsert;
