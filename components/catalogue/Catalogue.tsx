import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PackageSearch } from "lucide-react";
import EmptyState from "@/components/empty-state/EmptyState";
import { gridClass } from "@/components/product-grid/helpers/gridClass";
import CatalogueGrid from "@/components/catalogue/helpers/CatalogueGrid";
import { GridSkeleton } from "@/components/skeleton/Skeletons";
import { CATALOGUE_MENU, catalogueHref } from "@/constants/CATALOGUE_MENU";
import { findCatalogueProducts } from "@/lib/queries/catalogue";
import { readTableQuery } from "@/lib/helpers/table-query";
import { requireRole } from "@/lib/auth/viewer";

const Products = async ({ area, params, searchParams }: CatalogueProps) => {
	const [{ slug = [] }, search] = await Promise.all([params, searchParams]);
	const category = CATALOGUE_MENU.find((entry) => entry.slug === slug[0]);
	// shortcut: products are not linked to subcategories yet, so those links are "not found"
	if (slug.length > 1 || (slug.length === 1 && !category)) notFound();

	const { id } = await requireRole(area);
	const viewer: CatalogueViewer =
		area === "admin" ? { role: "admin" } : { role: "partner", partnerId: id };

	const { products, total } = await findCatalogueProducts(
		viewer,
		readTableQuery(search).page,
		category?.label,
	);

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
