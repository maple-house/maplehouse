import type { VariantMediaPurpose } from "@/constants/DATABASE";

const THUMB: VariantMediaPurpose[] = ["thumbnail", "swatch", "main"];
const GALLERY: VariantMediaPurpose[] = ["main", "swatch", "render", "gallery", "info"];

export const pickThumb = (images: ProductImage[]) =>
	THUMB.map((purpose) => images.find((image) => image.purpose === purpose)).find(Boolean) ?? null;

// In viewing order. One file can have two purposes, and is shown once
export const pickGallery = (images: ProductImage[]) =>
	GALLERY.flatMap((purpose) => images.filter((image) => image.purpose === purpose)).filter(
		(image, i, all) => all.findIndex(({ id }) => id === image.id) === i,
	);
