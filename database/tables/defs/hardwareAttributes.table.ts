import { boolean, integer, numeric, pgTable } from "drizzle-orm/pg-core";
import {
	attributeKeys,
	attributeRules,
	completeWhen,
	finishColumn,
	finishLink,
	positive,
} from "../helpers";
import {
	hardwareTypeOptions,
	materialOptions,
	overlayOptions,
	sizeOptions,
} from "@/database/enums";
import { KIND } from "@/constants/KINDS";

const { id: KIND_ID, table: T } = KIND.hardware;

export const hardwareAttributes = pgTable(
	T,
	{
		...attributeKeys(KIND_ID),
		size: sizeOptions("size"),
		finish: finishColumn(),
		piecesPerPack: numeric("pieces_per_pack"),
		hardwareType: hardwareTypeOptions("hardware_type"),
		material: materialOptions("material"),
		loadCapacityG: numeric("load_capacity_g"),
		openingAngleDeg: numeric("opening_angle_deg"),
		overlay: overlayOptions("overlay"),
		softClose: boolean("soft_close"),
		warrantyMonths: integer("warranty_months"),
		complete: boolean("complete")
			.notNull()
			.generatedAlwaysAs(completeWhen(`num_nulls(size, finish, pieces_per_pack) = 0`)),
	},
	(t) => [
		...attributeRules(T, "hardware_by_product", KIND_ID, t),
		finishLink(T, t.finish),
		positive(T, t.piecesPerPack),
		positive(T, t.loadCapacityG),
		positive(T, t.openingAngleDeg),
		positive(T, t.warrantyMonths),
	],
);

export type HardwareAttributes = typeof hardwareAttributes.$inferSelect;
export type NewHardwareAttributes = typeof hardwareAttributes.$inferInsert;
