import { ColourFamilies } from "@/database";

declare global {
	type ColourSwatchProps = {
		family?: ColourFamilies | null;
		name?: string | null;
		hex?: string | null;
		className?: string;
	};
}

export {};
