const once = (table: string, columns: string) => `
    DROP INDEX IF EXISTS ${table}_once;
    CREATE UNIQUE INDEX ${table}_once ON ${table} (product_id, ${columns}) NULLS NOT DISTINCT WHERE complete;
`;

export const laminateAttributesOnce = once(
	"laminate_attributes",
	"type, dimensions, thickness_mm, colour_family, texture, finish, material, lower(colour_name)",
);

export const edgeBandAttributesOnce = once(
	"edge_band_attributes",
	"width_mm, thickness_mm, roll_length_mm, finish, colour_family, texture, material, pre_glued, lower(colour_name)",
);

export const louverAttributesOnce = once(
	"louver_attributes",
	"type, dimensions, thickness_mm, finish, colour_family, texture, pieces_per_pack, lower(colour_name)",
);

export const panelAttributesOnce = once(
	"panel_attributes",
	"type, dimensions, thickness_mm, finish, colour_family, texture, backing, pieces_per_pack, decorated_sides, lower(colour_name)",
);

export const plyAttributesOnce = once(
	"ply_attributes",
	"type, dimensions, thickness_mm, grade, decorated_sides",
);

export const hardwareAttributesOnce = once("hardware_attributes", "size, finish, pieces_per_pack");

export const mouldingAttributesOnce = once(
	"moulding_attributes",
	"dimensions, thickness_mm, finish",
);

export const adhesiveAttributesOnce = once("adhesive_attributes", "pack_size");

export const flooringAttributesOnce = once(
	"flooring_attributes",
	"dimensions, thickness_mm, finish, colour_family, texture, wear_layer_mm, pieces_per_pack, lower(colour_name)",
);
