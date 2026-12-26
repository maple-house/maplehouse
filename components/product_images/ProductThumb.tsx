"use client";

import { useState } from "react";
import ImageViewer from "@/components/product_images/helpers/ImageViewer";
import Picture from "@/components/product_images/Picture";
import { pickGallery } from "@/lib/helpers/product-images";
import { cn } from "@/lib/utils";

const ProductThumb = ({ image, name, loadImages, className }: ProductThumbProps) => {
	const [open, setOpen] = useState(false);
	const [images, setImages] = useState<ProductImage[]>();
	const [index, setIndex] = useState(0);
	const [failed, setFailed] = useState(false);

	const box = cn(
		"block size-10 shrink-0 overflow-hidden rounded-swatch border border-line-strong",
		className,
	);

	if (!image || !loadImages)
		return (
			<span className={box}>
				<Picture image={image} sizes="40px" />
			</span>
		);

	const show = async (e: React.MouseEvent<HTMLButtonElement>) => {
		// Safari does not focus a clicked button, and the viewer grows from it
		e.currentTarget.focus();
		setIndex(0);
		setOpen(true);
		if (images) return;
		setFailed(false);
		try {
			setImages(pickGallery(await loadImages()));
		} catch {
			setFailed(true);
		}
	};

	return (
		<>
			<button
				type="button"
				aria-label={`Images of ${name}`}
				onClick={show}
				className={cn(box, "cursor-zoom-in outline-offset-[-2px] hover:border-ink-3")}
			>
				<Picture image={image} sizes="40px" />
			</button>
			{open && (
				<ImageViewer
					// The small image shows until the others arrive
					images={images?.length ? images : [image]}
					index={index}
					onChange={setIndex}
					name={name}
					note={
						failed ? "Couldn’t load the other images"
						: !images ? "Loading…"
						: undefined
					}
					onClose={() => setOpen(false)}
				/>
			)}
		</>
	);
};

export default ProductThumb;
