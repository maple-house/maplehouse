"use client";

import { useRef } from "react";
import Pagination from "@/components/pagination/Pagination";
import { gridClass } from "@/components/product_grid/helpers/gridClass";
import ProductCard from "@/components/product_grid/ProductCard";
import { cn } from "@/lib/utils";

const ProductGrid = ({
	products,
	page,
	total,
	pageSize = 48,
	pending = false,
	onPageChange,
}: ProductGridProps) => {
	const topRef = useRef<HTMLDivElement>(null);

	return (
		<div ref={topRef} className="scroll-mt-20">
			<ul
				aria-label="Products"
				aria-busy={pending}
				className={cn(gridClass, "transition-opacity", pending && "opacity-60")}
			>
				{products.map(({ id, ...product }, i) => (
					<li key={id} className="min-w-0">
						<ProductCard {...product} eager={i < 4} />
					</li>
				))}
			</ul>
			<Pagination
				page={page}
				pageSize={pageSize}
				total={total}
				onChange={(next) => {
					topRef.current?.scrollIntoView();
					onPageChange(next);
				}}
				className="mt-10 border-t border-line pt-4"
			/>
		</div>
	);
};

export default ProductGrid;
