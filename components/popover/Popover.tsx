"use client";

import {
	Popover as ShadcnPopover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const Popover = ({ trigger, className, ...props }: PopoverProps) => {
	return (
		<ShadcnPopover>
			<PopoverTrigger asChild>{trigger}</PopoverTrigger>
			<PopoverContent
				align="start"
				collisionPadding={16}
				className={cn("rounded-chip p-4 text-body shadow-2 ring-line", className)}
				{...props}
			/>
		</ShadcnPopover>
	);
};

export default Popover;
