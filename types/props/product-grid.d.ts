declare global {
	type ProductCardProps = {
		href: string;
		// The code shows when there is one, and the name when there is not
		code?: string | null;
		name?: string | null;
		image?: ProductImage | null;
		closeUp?: ProductImage | null;
		thicknessMm?: number | string | null;
		size?: string | null;
		mrpPaise?: bigint | number | null;
		eager?: boolean;
	};

	type ProductGridProps = {
		products: (Omit<ProductCardProps, "eager"> & { id: string | number })[];
		page: number;
		total: number;
		pageSize?: number;
		pending?: boolean;
		onPageChange: (page: number) => void;
	};
}

export {};
