"use client";

import { useState } from "react";
import ImageControls from "@/components/product-images/helpers/ImageControls";
import ImageStrip from "@/components/product-images/helpers/ImageStrip";
import ImageTrack from "@/components/product-images/helpers/ImageTrack";
import ImageViewer from "@/components/product-images/helpers/ImageViewer";
import Picture from "@/components/product-images/Picture";
import { useImageStep } from "@/components/product-images/helpers/useImageStep";
import { pickGallery } from "@/lib/helpers/product-images";
import { cn } from "@/lib/utils";

const ProductGallery = ({ images: all, name, className }: ProductGalleryProps) => {
	const images = pickGallery(all);
	const [open, setOpen] = useState(false);
	// By id, so another variant's images start again at the first
	const [chosen, setChosen] = useState<string>();
	const index = Math.max(
		0,
		images.findIndex(({ id }) => id === chosen),
	);
	const go = (next: number) => setChosen(images[next].id);
	const { step, onKeyDown } = useImageStep({ images, index, onChange: go });

	return (
		<>
			<section
				aria-label={`Images of ${name}`}
				onKeyDown={onKeyDown}
				className={cn("grid min-w-0 gap-3", className)}
			>
				{images.length > 0 ?
					<button
						type="button"
						aria-label={`Open full screen: ${images[index].alt}`}
						onClick={(e) => {
							// Safari does not focus a clicked button, and the viewer grows from it
							e.currentTarget.focus();
							setOpen(true);
						}}
						className="block aspect-square w-full cursor-zoom-in border border-line"
					>
						<ImageTrack
							key={images[0].id}
							images={images}
							index={index}
							onChange={go}
							sizes="(min-width: 768px) 50vw, 100vw"
						/>
					</button>
				:	<div className="aspect-square border border-line">
						<Picture sizes="0px" />
					</div>
				}
				{images.length > 1 && (
					<>
						<ImageControls index={index} count={images.length} onStep={step} />
						<div className="flex min-w-0 justify-center">
							<ImageStrip images={images} index={index} onChange={go} />
						</div>
					</>
				)}
			</section>
			{/* Outside the section, or its arrow keys would move twice */}
			{open && (
				<ImageViewer
					images={images}
					index={index}
					onChange={go}
					name={name}
					onClose={() => setOpen(false)}
				/>
			)}
		</>
	);
};

export default ProductGallery;
