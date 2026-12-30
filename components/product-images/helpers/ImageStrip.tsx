"use client";

import { useEffect, useRef } from "react";
import Picture from "@/components/product-images/Picture";
import { cn } from "@/lib/utils";

const ImageStrip = ({ images, index, onChange }: ImageStepProps) => {
	const listRef = useRef<HTMLUListElement>(null);

	// Keeps the current one in view, without scrolling the page
	useEffect(() => {
		const list = listRef.current;
		const item = list?.children[index] as HTMLElement | undefined;
		if (list && item)
			list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
	}, [index]);

	return (
		<ul
			ref={listRef}
			className="relative flex max-w-full gap-2 overflow-x-auto p-1 [scrollbar-width:none] motion-safe:scroll-smooth"
		>
			{images.map((image, i) => (
				<li key={image.id} className="shrink-0">
					<button
						type="button"
						aria-label={`Image ${i + 1} of ${images.length}: ${image.alt}`}
						aria-current={i === index || undefined}
						onClick={() => onChange(i)}
						className={cn(
							"block size-14 cursor-pointer overflow-hidden rounded-swatch border border-line-strong ring-1 ring-transparent transition-[border-color,box-shadow] duration-200 hover:border-ink-3 tablet:size-16",
							i === index && "border-ink ring-ink hover:border-ink",
						)}
					>
						<Picture image={image} sizes="64px" />
					</button>
				</li>
			))}
		</ul>
	);
};

export default ImageStrip;
