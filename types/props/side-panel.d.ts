import type { ReactNode } from "react";

declare global {
	type SidePanelProps = {
		open: boolean;
		onOpenChange: (open: boolean) => void;
		title: string;
		status?: ReactNode;
		// Stops a click outside from closing the panel
		unsaved?: boolean;
		footer?: ReactNode;
		children: ReactNode;
	};
}

export {};
