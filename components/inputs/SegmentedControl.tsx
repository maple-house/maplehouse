"use client";

import { useLayoutEffect, useRef } from "react";
import { cva } from "class-variance-authority";
import Count from "@/components/count/Count";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const segmentedVariants = cva(
	"relative isolate max-w-full [scrollbar-width:none] justify-start overflow-x-auto motion-safe:scroll-smooth rounded-control bg-sunk p-1",
	{
		variants: {
			size: {
				sm: "h-8 [&_button]:px-2.5 [&_button]:text-meta",
				md: "h-9 [&_button]:px-3 [&_button]:text-body",
				lg: "h-11 [&_button]:px-4 [&_button]:text-[0.9375rem]",
			},
		},
		defaultVariants: { size: "md" },
	},
);

const SegmentedControl = ({
	options,
	value,
	onChange,
	size,
	iconsOnly,
	className,
	children,
	"aria-label": label,
}: SegmentedControlProps) => {
	const listRef = useRef<HTMLDivElement>(null);
	const lastRef = useRef<HTMLElement>(null);

	useLayoutEffect(() => {
		const list = listRef.current;
		const current = list?.querySelector<HTMLElement>("[data-state=active]");
		if (!list || !current) return;
		list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;

		// Slide the highlight from the last segment to this one (HeroUI's timing).
		const last = lastRef.current;
		lastRef.current = current;
		if (!last || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		current.querySelector("[data-highlight]")?.animate(
			{
				translate: [`${last.offsetLeft - current.offsetLeft}px`, "0px"],
				width: [`${last.offsetWidth}px`, `${current.offsetWidth}px`],
			},
			{ duration: 250, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
		);
	}, [value]);

	return (
		<Tabs value={value} onValueChange={onChange} className="min-w-0 flex-col gap-4">
			<TabsList
				ref={listRef}
				aria-label={label}
				className={cn(segmentedVariants({ size }), className)}
			>
				{options.map((option) => (
					<TabsTrigger
						key={option.value}
						value={option.value}
						disabled={option.disabled}
						aria-label={iconsOnly ? option.label : undefined}
						title={iconsOnly ? option.label : undefined}
						{...(!children && { "aria-controls": undefined })}
						className={cn(
							"h-full shrink-0 cursor-pointer rounded-[6px] py-0 text-ink-2 transition-colors duration-150 hover:text-ink",
							"focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-none",
							"data-[state=active]:font-semibold data-[state=active]:text-ink",
						)}
					>
						{option.value === value && (
							<span
								data-highlight
								className="absolute -inset-px -z-1 rounded-[6px] bg-raised shadow-1"
							/>
						)}
						{option.icon}
						{!iconsOnly && (
							<span
								data-label={option.label}
								className="grid after:invisible after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)]"
							>
								{option.label}
							</span>
						)}
						{option.count !== undefined && <Count value={option.count} />}
					</TabsTrigger>
				))}
			</TabsList>
			{children}
		</Tabs>
	);
};

export { SegmentedControl, segmentedVariants };
