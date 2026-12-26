import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PackageSearch } from "lucide-react";
import EmptyState from "@/components/empty_state/EmptyState";
import { gridClass } from "@/components/product_grid/helpers/gridClass";
import CatalogueGrid from "@/components/catalogue/helpers/CatalogueGrid";
import { GridSkeleton } from "@/components/skeleton/Skeletons";
import { CATALOGUE_MENU, catalogueHref } from "@/constants/CATALOGUE_MENU";
import { findCatalogueProducts } from "@/lib/db/catalogue-products";
import { readTableQuery } from "@/lib/helpers/table-query";
import { currentPartnerId } from "@/lib/viewer";

const Products = async ({ area, params, searchParams }: CatalogueProps) => {
	const [{ slug = [] }, search] = await Promise.all([params, searchParams]);
	const category = CATALOGUE_MENU.find((entry) => entry.slug === slug[0]);
	// shortcut: products are not linked to subcategories yet, so those links are "not found"
	if (slug.length > 1 || (slug.length === 1 && !category)) notFound();

	const partnerId = area === "partner" ? await currentPartnerId() : null;
	const viewer: CatalogueViewer | null =
		area === "admin" ? { role: "admin" }
		: partnerId ? { role: "partner", partnerId }
		: null;

	const { products, total } =
		viewer ?
			await findCatalogueProducts(viewer, readTableQuery(search).page, category?.label)
		:	{ products: [], total: 0 };

	return (
		<>
			<h1 className="mb-6 text-h2">{category?.label ?? "All products"}</h1>
			{total > 0 ?
				<CatalogueGrid
					total={total}
					products={products.map((product) => ({
						...product,
						// shortcut: opens nothing yet, change it when the product page exists
						href: catalogueHref(area, "product", product.id),
					}))}
				/>
			:	<EmptyState icon={<PackageSearch />} title="No products here yet" action={null} />}
		</>
	);
};

const Catalogue = (props: CatalogueProps) => (
	<Suspense
		fallback={
			<div className={gridClass}>
				<GridSkeleton count={12} />
			</div>
		}
	>
		<Products {...props} />
	</Suspense>
);

export default Catalogue;
