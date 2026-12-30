import { applyTableQuery } from "@/lib/helpers/table-query";
import { sampleImages } from "../product-images/samples";

const NAMES = ["Honey Oak", "Walnut Brown", "Pale Ash", "Smoked Elm", "Stone Grey", "Teak"];
const SIZES = ["8 × 4 ft", "10 × 4 ft", "7 × 3 ft"];

// Every 9th has no code, and every 7th has no thickness or size, like hardware
const PRODUCTS = Array.from({ length: 8000 }, (_, i) => ({
	id: i + 1,
	code: i % 9 === 8 ? null : `EX-${1001 + i}`,
	name: NAMES[i % NAMES.length],
	thicknessMm: i % 7 === 6 ? null : [1, 0.8, 1.25][i % 3],
	size: i % 7 === 6 ? null : SIZES[i % 3],
	mrpPaise: 180_000 + ((i * 37) % 90) * 2_500,
}));

// Stands in for a database query that returns one page and the total
export const findProducts = (query: TableQuery, pageSize: number) => {
	const { rows, total } = applyTableQuery(
		PRODUCTS,
		query,
		pageSize,
		["code", "name"],
		(row, id) => row[id as keyof typeof row],
	);

	return {
		total,
		products: rows.map((row) => {
			const images = sampleImages(row.id - 1, row.name);
			return {
				...row,
				href: "/admin/component-library/product-images",
				image: images.find(({ purpose }) => purpose === "main"),
				closeUp: images.find(({ purpose }) => purpose === "swatch"),
			};
		}),
	};
};
