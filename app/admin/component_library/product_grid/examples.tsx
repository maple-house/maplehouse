"use client";

import ProductGrid from "@/components/product_grid/ProductGrid";
import { useTableQuery } from "@/hooks/table/useTableQuery";

// Keeps the page number in the URL
export const Catalogue = (props: Pick<ProductGridProps, "products" | "total">) => {
	const { query, pending, onQueryChange } = useTableQuery();

	return (
		<ProductGrid
			{...props}
			page={query.page}
			pending={pending}
			onPageChange={(page) => onQueryChange({ ...query, page })}
		/>
	);
};
