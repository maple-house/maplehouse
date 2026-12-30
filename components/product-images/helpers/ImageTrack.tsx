"use client";

import { useRef, useState } from "react";
import Picture from "@/components/product-images/Picture";
import { cn } from "@/lib/utils";

const SWIPE = 40;

// All the images side by side. It slides to the current one, and follows a finger
const ImageTrack = ({ images, index, onChange, sizes, fit }: ImageTrackProps) => {
	const startX = useRef<number | null>(null);
	const [drag, setDrag] = useState<number | null>(null);

	// Loads the current image and its neighbours, then keeps them
	const [seen, setSeen] = useState<string[]>([]);
	const near = images.slice(Math.max(0, index - 1), index + 2).map(({ id }) => id);
	if (near.some((id) => !seen.includes(id))) setSeen([...new Set([...seen, ...near])]);

	const stop = () => {
		startX.current = null;
		setDrag(null);
	};

	return (
		<div
			onPointerDown={(e) => {
				if (e.pointerType === "touch" && e.isPrimary) startX.current = e.clientX;
			}}
			onPointerMove={(e) => {
				if (startX.current === null || !e.isPrimary) return;
				const moved = e.clientX - startX.current;
				// Pulls against you when there is nothing further that way
				setDrag(images[index + (moved < 0 ? 1 : -1)] ? moved : moved / 4);
			}}
			onPointerUp={(e) => {
				if (startX.current === null || !e.isPrimary) return;
				const moved = e.clientX - startX.current;
				const next = index + (moved < 0 ? 1 : -1);
				stop();
				if (Math.abs(moved) > SWIPE && images[next]) onChange(next);
			}}
			onPointerCancel={stop}
			className="size-full touch-pan-y touch-pinch-zoom overflow-hidden select-none"
		>
			<div
				style={{ transform: `translateX(calc(${index * -100}% + ${drag ?? 0}px))` }}
				className={cn(
					"flex size-full animate-in duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] fade-in-50",
					drag === null && "transition-transform",
				)}
			>
				{images.map((image, i) => (
					<span
						key={image.id}
						aria-hidden={i !== index || undefined}
						className="block size-full shrink-0"
					>
						{seen.includes(image.id) && (
							<Picture
								image={image}
								sizes={sizes}
								fit={fit ?? (image.purpose === "info" ? "contain" : "cover")}
								eager
								className={cn(fit === "contain" && "bg-transparent")}
							/>
						)}
					</span>
				))}
			</div>
		</div>
	);
};

export default ImageTrack;
