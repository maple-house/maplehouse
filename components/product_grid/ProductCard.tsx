import Link from "next/link";
import Price from "@/components/price/Price";
import Picture from "@/components/product_images/Picture";

const SIZES = "(min-width: 1100px) 25vw, (min-width: 768px) 33vw, 50vw";

const ProductCard = ({
	href,
	code,
	name,
	image,
	closeUp,
	thicknessMm,
	size,
	mrpPaise,
	eager,
}: ProductCardProps) => {
	const details = [size, thicknessMm && `${Number(thicknessMm)} mm`]
		.filter(Boolean)
		.join("\u2003|\u2003");

	return (
		<Link href={href} className="group/card block rounded-xs outline-offset-4">
			<span className="relative block aspect-square overflow-hidden rounded-xs">
				<span className="block size-full transition-transform duration-300 ease-out group-hover/card:scale-108 group-focus-visible/card:scale-108">
					<Picture image={image && { ...image, alt: "" }} sizes={SIZES} eager={eager} />
				</span>
				{closeUp && (
					<span className="absolute inset-0 hidden opacity-0 transition-opacity duration-200 group-hover/card:opacity-100 group-hover/card:delay-75 group-focus-visible/card:opacity-100 group-focus-visible/card:delay-75 pointer-fine:block">
						<Picture image={{ ...closeUp, alt: "" }} sizes={SIZES} />
					</span>
				)}
			</span>
			{/* One line when there is room. On phones the price drops under the name */}
			<span className="mt-3 px-3 flex flex-col gap-x-4 text-[1rem] leading-snug font-semibold text-ink tablet:flex-row tablet:items-baseline tablet:justify-between">
				<span className="min-w-0 truncate">{code || name}</span>
				{mrpPaise != null && (
					<span className="shrink-0">
						<span className="text-meta text-ink-3">MRP </span>
						<Price paise={mrpPaise} />
					</span>
				)}
			</span>
			{details && <span className="block px-3 text-body text-ink-2">{details}</span>}
		</Link>
	);
};

export default ProductCard;
