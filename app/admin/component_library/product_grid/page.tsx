import { Suspense } from "react";
import type { Metadata } from "next";
import { gridClass } from "@/components/product_grid/helpers/gridClass";
import { GridSkeleton } from "@/components/skeleton/Skeletons";
import { readTableQuery } from "@/lib/helpers/table-query";
import { findProducts } from "./data";
import { Catalogue } from "./examples";

export const metadata: Metadata = { title: "Product grid · Component library" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const Products = async ({ searchParams }: Props) => {
	return <Catalogue {...findProducts(readTableQuery(await searchParams), 48)} />;
};

const ProductGridPage = ({ searchParams }: Props) => {
	return (
		<main className="min-h-dvh bg-board">
			<div className="mx-auto w-full max-w-300 p-4 tablet:p-8">
				<h1 className="mb-8 text-h2">Laminates</h1>
				<Suspense
					fallback={
						<div className={gridClass}>
							<GridSkeleton count={12} />
						</div>
					}
				>
					<Products searchParams={searchParams} />
				</Suspense>
			</div>
		</main>
	);
};

export default ProductGridPage;
