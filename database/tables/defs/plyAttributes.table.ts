import {
	appearanceGradeOptions,
	areaOptions,
	bendingClassOptions,
	coreOptions,
	decoratedSidesOptions,
	emissionClassOptions,
	faceVeneerOptions,
	fireRatingOptions,
	gradeOptions,
	isStandardOptions,
	materialOptions,
	plyTypes,
	PlyTypes,
} from "@/database/enums";
import { boolean, integer, numeric, pgTable } from "drizzle-orm/pg-core";
import {
	attributeKeys,
	attributeRules,
	completeWhen,
	dimensionsColumn,
	dimensionsLink,
	positive,
	requiredFor,
	usedOnly,
} from "../helpers";
import { KIND } from "@/constants/KINDS";

const { id: KIND_ID, table: T } = KIND.ply;
const PLYWOOD = ["Plywood"] as const satisfies readonly PlyTypes[];
const PLIES = [
	"Plywood",
	"BWP Ply",
	"Marine Board",
	"Marine Ply",
] as const satisfies readonly PlyTypes[];
const BOARDS = ["MDF Board", "HDHMR"] as const satisfies readonly PlyTypes[];
const GRADED = ["Plywood", "MDF Board"] as const satisfies readonly PlyTypes[];

export const plyAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		type: plyTypes("type"),
		dimensions: dimensionsColumn(),
		thicknessMm: numeric("thickness_mm"),
		grade: gradeOptions("grade"),
		material: materialOptions("material"),
		core: coreOptions("core"),
		faceVeneer: faceVeneerOptions("face_veneer"),
		appearanceGrade: appearanceGradeOptions("appearance_grade"),
		bendingClass: bendingClassOptions("bending_class"),
		useArea: areaOptions("use_area"),
		fireRatings: fireRatingOptions("fire_ratings").array(),
		isStandards: isStandardOptions("is_standards").array(),
		emissionClass: emissionClassOptions("emission_class"),
		warrantyMonths: integer("warranty_months"),
		decoratedSides: decoratedSidesOptions("decorated_sides"),
		densityKgM3: numeric("density_kg_m3"),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(
				completeWhen(
					`type IS NOT NULL AND num_nulls(dimensions, thickness_mm) = 0
					AND ${requiredFor("grade", GRADED)}
					AND ${requiredFor("decorated_sides", BOARDS)}`,
				),
			),
	},
	(t) => [
		...attributeRules(T, "ply_by_product", KIND_ID, t),
		dimensionsLink(T, t.dimensions),
		positive(T, t.thicknessMm),
		positive(T, t.densityKgM3),
		positive(T, t.warrantyMonths),
		usedOnly(T, t.appearanceGrade, t.type, PLYWOOD),
		usedOnly(T, t.bendingClass, t.type, PLIES),
		usedOnly(T, t.core, t.type, PLIES),
		usedOnly(T, t.faceVeneer, t.type, PLIES),
		usedOnly(T, t.material, t.type, PLIES),
		usedOnly(T, t.decoratedSides, t.type, BOARDS),
		usedOnly(T, t.densityKgM3, t.type, BOARDS),
		usedOnly(T, t.grade, t.type, GRADED),
	],
);

export type PlyAttributes = typeof plyAttributes.$inferSelect;
export type NewPlyAttributes = typeof plyAttributes.$inferInsert;
