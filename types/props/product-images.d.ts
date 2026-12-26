import type { ReactNode, RefObject } from "react";
import type { VariantMediaPurpose } from "@/constants/DATABASE";

declare global {
	type ProductImage = {
		id: string;
		src: string;
		alt: string;
		purpose: VariantMediaPurpose;
	};

	type ProductThumbProps = {
		image?: ProductImage | null;
		name: string;
		loadImages?: () => Promise<ProductImage[]>;
		className?: string;
	};

	type ProductGalleryProps = { images: ProductImage[]; name: string; className?: string };

	type PictureProps = {
		image?: ProductImage | null;
		sizes: string;
		fit?: "cover" | "contain";
		eager?: boolean;
		className?: string;
	};

	type ImageStepProps = {
		images: ProductImage[];
		index: number;
		onChange: (index: number) => void;
	};

	type ImageTrackProps = ImageStepProps & Pick<PictureProps, "sizes" | "fit">;

	type ImageControlsProps = { index: number; count: number; onStep: (by: number) => void };

	type ViewerStageProps = {
		ref: RefObject<HTMLDivElement | null>;
		opener: HTMLElement | null;
		children: ReactNode;
	};

	type ImageViewerProps = ImageStepProps & {
		name: string;
		note?: string;
		onClose: () => void;
	};
}

export {};
