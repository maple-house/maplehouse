"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

// Fills its box. Shows an icon when there is no image, or it cannot load
const Picture = ({ image, sizes, fit = "cover", eager, className }: PictureProps) => {
	const [failed, setFailed] = useState<string>();

	return (
		<span className={cn("relative grid size-full place-items-center overflow-hidden bg-sunk", className)}>
			{image && failed !== image.src ?
				<Image
					key={image.src}
					fill
					src={image.src}
					alt={image.alt}
					sizes={sizes}
					loading={eager ? "eager" : "lazy"}
					draggable={false}
					onError={() => setFailed(image.src)}
					className={fit === "cover" ? "object-cover" : "object-contain"}
				/>
			:	<>
					<ImageOff aria-hidden="true" className="size-1/3 max-h-8 max-w-8 text-ink-3" />
					<span className="sr-only">{image?.alt ?? "No image"}</span>
				</>
			}
		</span>
	);
};

export default Picture;
