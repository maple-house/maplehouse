"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/inputs/SegmentedControl";
import ProductGallery from "@/components/product_images/ProductGallery";
import ProductThumb from "@/components/product_images/ProductThumb";
import { pickThumb } from "@/lib/helpers/product-images";
import { sampleImages } from "./samples";

const VARIANTS = ["EX-1001", "EX-1002", "EX-1003"];

export const GalleryExample = () => {
	const [code, setCode] = useState(VARIANTS[0]);

	return (
		<div className="grid max-w-md gap-4">
			<SegmentedControl
				aria-label="Variant"
				options={VARIANTS.map((value) => ({ value, label: value }))}
				value={code}
				onChange={setCode}
			/>
			<ProductGallery name={code} images={sampleImages(VARIANTS.indexOf(code), code)} />
		</div>
	);
};

const wait = () => new Promise((done) => setTimeout(done, 600));

export const ThumbExamples = () => {
	const images = sampleImages(3, "EX-1004");
	const thumb = pickThumb(images);

	return (
		<ul className="grid gap-4 text-body">
			<li className="flex items-center gap-3">
				<ProductThumb
					name="EX-1004"
					image={thumb}
					loadImages={async () => {
						await wait();
						return images;
					}}
				/>
				Opens the viewer
			</li>
			<li className="flex items-center gap-3">
				<ProductThumb name="EX-1004" image={thumb} />
				Picture only
			</li>
			<li className="flex items-center gap-3">
				<ProductThumb name="EX-1005" />
				No image
			</li>
			<li className="flex items-center gap-3">
				<ProductThumb
					name="EX-1006"
					image={{ id: "broken", src: "/missing.svg", alt: "EX-1006", purpose: "swatch" }}
				/>
				Image that can’t load
			</li>
			<li className="flex items-center gap-3">
				<ProductThumb
					name="EX-1004"
					image={thumb}
					loadImages={async () => {
						await wait();
						throw new Error("Sample failure");
					}}
				/>
				Other images fail to load
			</li>
		</ul>
	);
};
