import { TINTS } from "@/constants/TINTS";
import { ReactNode } from "react";

declare global {
	type CatalogueLink = { label: string; slug: string; image: string };

	type CatalogueCategory = CatalogueLink & {
		tint: keyof typeof TINTS;
		items: CatalogueLink[];
	};

	type NavbarProps = { area: SidebarArea };

	type CategoryPanelProps = NavbarProps & {
		category: CatalogueCategory;
		onShow: (image: string) => void;
	};

	type PanelPhotoProps = { open: string; photo: string };

	type MenuTileProps = { image: string; label: string; note?: string; sizes: string };

	type FillUnderlineProps = { active?: boolean; className?: string; children: ReactNode };
}

export {};
