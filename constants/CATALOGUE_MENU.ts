import ROUTES from "./ROUTES";

// Stock image from unsplash for demo purposes
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&q=80`;

export const CATALOGUE_MENU: CatalogueCategory[] = [
	{
		label: "Surfaces",
		slug: "surfaces",
		tint: "sky",
		image: photo("1622372738946-62e02505feb3"),
		items: [
			{ label: "Veneer", slug: "veneer", image: photo("1611600700192-d87eaeed4f81") },
			{ label: "Laminates", slug: "laminates", image: photo("1768591189203-8c05a55a36f5") },
			{
				label: "PVC laminates",
				slug: "pvc-laminates",
				image: photo("1528458909336-e7a0adfed0a5"),
			},
			{
				label: "Acrylic laminates",
				slug: "acrylic-laminates",
				image: photo("1765766601532-90e9b96320c8"),
			},
			{
				label: "Inner laminates",
				slug: "inner-laminates",
				image: photo("1672137233327-37b0c1049e77"),
			},
			{
				label: "Printed laminates",
				slug: "printed-laminates",
				image: photo("1553532434-5ab5b6b84993"),
			},
			{ label: "Edge band", slug: "edge-band", image: photo("1690768162439-7ca7a1813038") },
		],
	},
	{
		label: "Louvers and flutes",
		slug: "louvers-and-flutes",
		tint: "mint",
		image: photo("1633604712918-6ab1173d0ecd"),
		items: [
			{
				label: "Charcoal louvers",
				slug: "charcoal-louvers",
				image: photo("1543751416-705d3e34d02a"),
			},
			{
				label: "Fluted laminates",
				slug: "fluted-laminates",
				image: photo("1585773818428-b50bebdc2344"),
			},
			{
				label: "Fluted acrylic",
				slug: "fluted-acrylic",
				image: photo("1762012591530-8a5774095ebe"),
			},
			{ label: "Fluted PVC", slug: "fluted-pvc", image: photo("1645366111342-1129e8115a01") },
			{ label: "WPC louvers", slug: "wpc-louvers", image: photo("1543646269-fcc4ba67ac5f") },
			{
				label: "MDF louvers",
				slug: "mdf-louvers",
				image: photo("1571062618385-7cf10f16a2f4"),
			},
			{
				label: "3D HDHMR louvers",
				slug: "3d-hdhmr-louvers",
				image: photo("1788617983200-163ea601f8d3"),
			},
			{
				label: "Flexi louvers",
				slug: "flexi-louvers",
				image: photo("1776670993620-ee90d18e8735"),
			},
		],
	},
	{
		label: "Wall paneling",
		slug: "wall-paneling",
		tint: "lilac",
		image: photo("1745920783689-9093abd02648"),
		items: [
			{
				label: "Charcoal paneling",
				slug: "charcoal-paneling",
				image: photo("1635789146064-ffa7966c32e3"),
			},
			{
				label: "Textured PVC",
				slug: "textured-pvc",
				image: photo("1782267116282-7a55232af0c5"),
			},
			{
				label: "Stone veneers",
				slug: "stone-veneers",
				image: photo("1786168923588-45f815c076c6"),
			},
			{ label: "PU stone", slug: "pu-stone", image: photo("1781358888669-d67d6a60752b") },
			{ label: "Clay sheet", slug: "clay-sheet", image: photo("1555181937-efe4e074a301") },
			{ label: "3D MDF", slug: "3d-mdf", image: photo("1695066380132-139a0f26743f") },
			{ label: "Mosaics", slug: "mosaics", image: photo("1550820946-1c6f7b8e2030") },
			{ label: "Clads", slug: "clads", image: photo("1531824475211-72594993ce2a") },
		],
	},
	{
		label: "Ply",
		slug: "ply",
		tint: "butter",
		image: photo("1700973408133-b45276ec8feb"),
		items: [
			{ label: "Plywood", slug: "plywood", image: photo("1571205086863-9d186c5cb8fb") },
			{ label: "MDF board", slug: "mdf-board", image: photo("1558051815-0f18e64e6280") },
			{ label: "HDHMR", slug: "hdhmr", image: photo("1605367615038-4e3f139fa991") },
			{ label: "BWP ply", slug: "bwp-ply", image: photo("1771681278446-6f8eb0c7323f") },
			{
				label: "Marine board",
				slug: "marine-board",
				image: photo("1590635022668-81cc8696a19d"),
			},
			{ label: "Marine ply", slug: "marine-ply", image: photo("1514480854622-ef7d8f2c572f") },
		],
	},
	{
		label: "Hardware",
		slug: "hardware",
		tint: "slate",
		image: photo("1693892985308-44965a6060d1"),
		items: [],
	},
	{
		label: "More products",
		slug: "more-products",
		tint: "blush",
		image: photo("1769736438943-3c57cbd02c22"),
		items: [
			{ label: "Mouldings", slug: "mouldings", image: photo("1629410435734-68489d77f05f") },
			{ label: "Adhesive", slug: "adhesive", image: photo("1760378367757-af1a1a7f062e") },
			{
				label: "SPC flooring",
				slug: "spc-flooring",
				image: photo("1575204015311-0fe377370780"),
			},
		],
	},
];

export const catalogueHref = (area: SidebarArea, ...slugs: string[]) =>
	[ROUTES[area === "admin" ? "ADMIN" : "PARTNER"].CATALOGUE, ...slugs].join("/");
