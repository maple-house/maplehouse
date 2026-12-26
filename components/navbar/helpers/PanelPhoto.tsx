"use client";

import { useState } from "react";
import Image from "next/image";
import { panelMotion } from "@/components/navbar/helpers/panelMotion";
import { CATALOGUE_MENU } from "@/constants/CATALOGUE_MENU";
import { cn } from "@/lib/utils";

// One photo area for every category. A new photo fades in on top and the old one stays solid below, so nothing blinks
const PanelPhoto = ({ open, photo }: PanelPhotoProps) => {
	const [visited, setVisited] = useState<string[]>([]);
	const [loaded, setLoaded] = useState<string[]>([]);
	const [layers, setLayers] = useState<{ id: number; src: string }[]>([]);

	if (open && !visited.includes(open)) setVisited([...visited, open]);

	const top = layers.at(-1);
	if (photo && loaded.includes(photo) && top?.src !== photo)
		setLayers([...layers, { id: (top?.id ?? 0) + 1, src: photo }]);

	// The category photos load early. Those of the types load when their category first opens
	const sources = CATALOGUE_MENU.flatMap(({ slug, image, items }) =>
		visited.includes(slug) ? [image, ...items.map((item) => item.image)] : [image],
	);

	return (
		<div
			aria-hidden="true"
			className={cn(
				"pointer-events-none absolute top-full left-0 h-104 w-5/12 overflow-hidden bg-sunk max-desktop:hidden",
				panelMotion(!!open),
			)}
		>
			{sources.map((src) => (
				<Image
					key={src}
					src={src}
					alt=""
					fill
					sizes="42vw"
					fetchPriority="low"
					onLoad={() => setLoaded((all) => (all.includes(src) ? all : [...all, src]))}
					className="object-cover opacity-0"
				/>
			))}
			{layers.map(({ id, src }) => (
				<Image
					key={id}
					src={src}
					alt=""
					fill
					sizes="42vw"
					loading="eager"
					decoding="sync"
					onAnimationEnd={() => setLayers((all) => all.filter((layer) => layer.id >= id))}
					className="animate-in object-cover duration-400 ease-out fade-in-0"
				/>
			))}
		</div>
	);
};

export default PanelPhoto;
