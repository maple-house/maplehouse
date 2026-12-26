import type { ComponentProps, ReactElement } from "react";
import type { PopoverContent } from "@/components/ui/popover";

declare global {
	type PopoverProps = ComponentProps<typeof PopoverContent> & {
		trigger: ReactElement;
		"aria-label": string;
	};
}

export {};
