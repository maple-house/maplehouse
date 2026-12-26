import { ReactNode } from "react";

declare global {
	type KeyValueListProps = {
		groups: { label: string; value?: ReactNode }[][];
		className?: string;
	};
}

export {};
