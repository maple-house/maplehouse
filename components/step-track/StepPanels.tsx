"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const StepPanels = ({ current, panels, className }: StepPanelsProps) => {
	const boxRef = useRef<HTMLDivElement>(null);
	const shown = Math.min(current, panels.length - 1);
	const lastRef = useRef(shown);

	useLayoutEffect(() => {
		const box = boxRef.current;
		const from = lastRef.current;
		lastRef.current = shown;
		if (!box || from === shown) return;
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

		const last = box.children[from] as HTMLElement;
		const next = box.children[shown] as HTMLElement;
		const side = shown > from ? 1 : -1;
		const timing = { duration: 400, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
		const height = box.getAnimations().length ? box.offsetHeight : last.offsetHeight + 8;

		box.animate({ height: [`${height}px`, `${next.offsetHeight + 8}px`] }, timing);
		next.animate({ translate: [`${side * 3}rem`, "0"], opacity: [0, 0, 1] }, timing);
		last.animate(
			{
				visibility: ["visible", "visible"],
				translate: ["0", `${side * -3}rem`],
				opacity: [1, 0],
			},
			{ duration: 120, easing: "ease-out" },
		);
	}, [shown]);

	return (
		<div ref={boxRef} className={cn("relative -m-1 overflow-clip p-1", className)}>
			{panels.map((panel, i) => (
				<div key={i} className={cn(i !== shown && "invisible absolute inset-x-1 top-1")}>
					{panel}
				</div>
			))}
		</div>
	);
};

export default StepPanels;
