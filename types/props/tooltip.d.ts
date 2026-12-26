import type { ReactElement } from "react";

declare global {
	type IconTooltipProps = {
		label: string;
		side?: "top" | "right" | "bottom" | "left";
		className?: string;
		children: ReactElement;
	};
}

export {};
