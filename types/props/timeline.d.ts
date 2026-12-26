import type { ReactNode } from "react";

declare global {
	type TimelineProps = {
		entries: {
			id: string | number;
			what: ReactNode;
			who: string;
			at: Date;
			changes?: { label: string; before?: ReactNode; after?: ReactNode }[];
		}[];
		className?: string;
	};
}

export {};
