// The 9 product kinds
// Ids are fixed: attribute tables, the product_kinds seed, the variant_complete view and the z_finish triggers use this list
export const KINDS = [
	{ id: 1, kind: "laminate", table: "laminate_attributes" },
	{ id: 2, kind: "edge_band", table: "edge_band_attributes" },
	{ id: 3, kind: "louver", table: "louver_attributes" },
	{ id: 4, kind: "panel", table: "panel_attributes" },
	{ id: 5, kind: "ply", table: "ply_attributes" },
	{ id: 6, kind: "hardware", table: "hardware_attributes" },
	{ id: 7, kind: "moulding", table: "moulding_attributes" },
	{ id: 8, kind: "adhesive", table: "adhesive_attributes" },
	{ id: 9, kind: "flooring", table: "flooring_attributes" },
] as const;

type KindRow = (typeof KINDS)[number];
export type Kind = KindRow["kind"];
export type KindId = KindRow["id"];

export const KIND = Object.fromEntries(KINDS.map((k) => [k.kind, k])) as {
	[K in KindRow as K["kind"]]: K;
};
