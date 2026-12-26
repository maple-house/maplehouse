import type { ReactNode } from "react";

declare global {
	type StatCardProps = {
		icon: ReactNode;
		tint?: ChartTint;
		label: string;
		value: ReactNode;
		change?: { direction: "up" | "down" | "flat"; text: string };
		chart?: ReactNode;
		chartSide?: "bottom" | "right";
		live?: boolean;
		className?: string;
	};
}

export {};
