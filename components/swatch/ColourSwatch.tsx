"use client";

import { useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const ColourSwatch = ({ family, name, hex, className }: ColourSwatchProps) => {
	const [open, setOpen] = useState(false);
	const title = name || family || "Colour not set";
	const details = [name && family, hex?.toUpperCase()].filter(Boolean).join(" · ");

	return (
		<Tooltip open={open} onOpenChange={setOpen}>
			<TooltipTrigger
				type="button"
				aria-label={[title, details].filter(Boolean).join(", ")}
				onClick={(e) => {
					e.preventDefault();
					setOpen(true);
				}}
				style={{ backgroundColor: hex ?? undefined }}
				className={cn(
					"size-9 shrink-0 rounded-swatch border border-line-strong bg-sunk outline-none focus-visible:border-info focus-visible:ring-3 focus-visible:ring-info/30",
					!hex && "border-dashed",
					className,
				)}
			/>
			<TooltipContent sideOffset={6} className="grid gap-0.5 rounded-control">
				<span className="font-semibold">{title}</span>
				{details && <span className="tabular-nums opacity-80">{details}</span>}
			</TooltipContent>
		</Tooltip>
	);
};

export { ColourSwatch };
