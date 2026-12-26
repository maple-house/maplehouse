import type { ReactNode } from "react";

declare global {
	type EmptyStateProps = {
		variant?: "page" | "grid" | "table";
		tint?: "sky" | "mint" | "lilac" | "butter" | "slate" | "blush";
		icon: ReactNode;
		title: string;
		action: ReactNode;
		className?: string;
	};
}

export {};
