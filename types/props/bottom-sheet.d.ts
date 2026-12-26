import type { ReactElement, ReactNode } from "react";

declare global {
	type BottomSheetProps = {
		trigger: ReactElement;
		title: string;
		footer?: ReactNode;
		children: ReactNode;
	};
}

export {};
