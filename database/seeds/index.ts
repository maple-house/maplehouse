import { KINDS } from "@/constants/KINDS";

// GST state codes. 25 (old Daman and Diu) and 28 (old Andhra Pradesh) are no longer used.
const STATES: [string, string][] = [
	["01", "Jammu and Kashmir"],
	["02", "Himachal Pradesh"],
	["03", "Punjab"],
	["04", "Chandigarh"],
	["05", "Uttarakhand"],
	["06", "Haryana"],
	["07", "Delhi"],
	["08", "Rajasthan"],
	["09", "Uttar Pradesh"],
	["10", "Bihar"],
	["11", "Sikkim"],
	["12", "Arunachal Pradesh"],
	["13", "Nagaland"],
	["14", "Manipur"],
	["15", "Mizoram"],
	["16", "Tripura"],
	["17", "Meghalaya"],
	["18", "Assam"],
	["19", "West Bengal"],
	["20", "Jharkhand"],
	["21", "Odisha"],
	["22", "Chhattisgarh"],
	["23", "Madhya Pradesh"],
	["24", "Gujarat"],
	["26", "Dadra and Nagar Haveli and Daman and Diu"],
	["27", "Maharashtra"],
	["29", "Karnataka"],
	["30", "Goa"],
	["31", "Lakshadweep"],
	["32", "Kerala"],
	["33", "Tamil Nadu"],
	["34", "Puducherry"],
	["35", "Andaman and Nicobar Islands"],
	["36", "Telangana"],
	["37", "Andhra Pradesh"],
	["38", "Ladakh"],
	["97", "Other Territory"],
];

const CATEGORIES: [number, string][] = [
	[1, "Surfaces"],
	[2, "Louvers and flutes"],
	[3, "Wall paneling"],
	[4, "Ply"],
	[5, "Hardware"],
	[6, "More products"],
];

// Category of each kind, by KINDS id.
const KIND_CATEGORY: Record<number, number> = {
	1: 1,
	2: 1,
	3: 2,
	4: 3,
	5: 4,
	6: 5,
	7: 6,
	8: 6,
	9: 6,
};

const FINISHES: [string, string][] = [
	["AFX", "AFX"],
	["BRL", "Barrel"],
	["HDG", "HD Glosss"],
	["SAT", "Satin"],
	["SUD", "Suede"],
];
const DIMENSIONS: [string, number, number][] = [
	["Standard", 8, 4],
	["Door Special", 7, 3],
	["M", 10, 4],
];

const NUMBER_FORMATS: [string, string][] = [
	["invoice", "INV"],
	["credit_note", "CN"],
];

const values = (rows: (string | number)[][]) =>
	rows
		.map(
			(r) =>
				`(${r.map((v) => (typeof v === "number" ? v : `'${v.replaceAll("'", "''")}'`)).join(", ")})`,
		)
		.join(",\n    ");

export const seeds = `
INSERT INTO states (code, name) VALUES
    ${values(STATES)}
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name WHERE states.name IS DISTINCT FROM EXCLUDED.name;

INSERT INTO categories (id, name) OVERRIDING SYSTEM VALUE VALUES
    ${values(CATEGORIES)}
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name WHERE categories.name IS DISTINCT FROM EXCLUDED.name;
SELECT setval(pg_get_serial_sequence('categories', 'id'), (SELECT max(id) FROM categories));

INSERT INTO product_kinds (id, kind, category_id, attribute_table) OVERRIDING SYSTEM VALUE VALUES
    ${values(KINDS.map((k) => [k.id, k.kind, KIND_CATEGORY[k.id], k.table]))}
ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, category_id = EXCLUDED.category_id, attribute_table = EXCLUDED.attribute_table
WHERE (product_kinds.kind, product_kinds.category_id, product_kinds.attribute_table)
      IS DISTINCT FROM (EXCLUDED.kind, EXCLUDED.category_id, EXCLUDED.attribute_table);
SELECT setval(pg_get_serial_sequence('product_kinds', 'id'), (SELECT max(id) FROM product_kinds));

INSERT INTO finish_options (code, name) VALUES
    ${values(FINISHES)}
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name WHERE finish_options.name IS DISTINCT FROM EXCLUDED.name;

INSERT INTO dimensions_options (code, length_ft, width_ft) VALUES
    ${values(DIMENSIONS)}
ON CONFLICT (code) DO NOTHING;

INSERT INTO number_formats (kind, prefix) VALUES
    ${values(NUMBER_FORMATS)}
ON CONFLICT (kind) DO UPDATE SET prefix = EXCLUDED.prefix WHERE number_formats.prefix IS DISTINCT FROM EXCLUDED.prefix;
`;
