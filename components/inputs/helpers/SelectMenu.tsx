"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

const SCROLL_MS = 150;

const scrollToEdge = (list: HTMLElement, edge: "top" | "bottom") => {
	const from = list.scrollTop;
	const to = edge === "top" ? 0 : list.scrollHeight - list.clientHeight;
	const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const start = performance.now();

	const step = (now: number) => {
		const t = instant ? 1 : Math.min(1, Math.max(0, (now - start) / SCROLL_MS));
		list.scrollTop = from + (to - from) * (1 - (1 - t) ** 3);
		if (t < 1) requestAnimationFrame(step);
	};
	requestAnimationFrame(step);
};

const SelectMenu = ({ children }: { children: React.ReactNode }) => {
	const listRef = useRef<HTMLDivElement>(null);
	const [more, setMore] = useState({ top: false, bottom: false });

	const measure = () => {
		const list = listRef.current;
		if (!list) return;
		const top = list.scrollTop > 1;
		const bottom = list.scrollTop + list.clientHeight < list.scrollHeight - 1;
		setMore((m) => (m.top === top && m.bottom === bottom ? m : { top, bottom }));
	};

	useEffect(() => {
		if (!listRef.current) return;
		const observer = new ResizeObserver(measure);
		observer.observe(listRef.current);
		return () => observer.disconnect();
	}, []);

	return (
		<>
			<SelectPrimitive.Viewport
				ref={listRef}
				onScroll={measure}
				className="w-full min-w-(--radix-select-trigger-width) scroll-py-9"
			>
				{children}
			</SelectPrimitive.Viewport>
			{(["top", "bottom"] as const).map(
				(edge) =>
					more[edge] && (
						<div
							key={edge}
							aria-hidden="true"
							onClick={() => listRef.current && scrollToEdge(listRef.current, edge)}
							className={cn(
								"absolute inset-x-0 z-10 grid h-8 cursor-pointer place-items-center from-popover from-60% text-ink-3 transition-colors duration-150 hover:text-ink",
								edge === "top" ? "top-0 bg-linear-to-b" : "bottom-0 bg-linear-to-t",
							)}
						>
							{edge === "top" ?
								<ChevronUp className="size-4" />
							:	<ChevronDown className="size-4" />}
						</div>
					),
			)}
		</>
	);
};

export { SelectMenu };
