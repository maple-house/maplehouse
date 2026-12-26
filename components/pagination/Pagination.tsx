"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import { cn } from "@/lib/utils";

const range = (from: number, to: number) =>
	Array.from({ length: to - from + 1 }, (_, i) => from + i);

const places = (page: number, last: number) =>
	last <= 7 ? range(1, last)
	: page <= 4 ? [...range(1, 5), 0, last]
	: page >= last - 3 ? [1, 0, ...range(last - 4, last)]
	: [1, 0, page - 1, page, page + 1, 0, last];

const Pagination = ({ page, pageSize, total, onChange, className }: PaginationProps) => {
	const last = Math.max(1, Math.ceil(total / pageSize));
	const current = Math.min(page, last);
	const start = (current - 1) * pageSize;
	const n = (value: number) => value.toLocaleString("en-IN");

	const arrow = (label: string, to: number, icon: React.ReactNode) => (
		<Button
			variant="ghost"
			size="icon"
			aria-label={label}
			disabled={to < 1 || to > last}
			onClick={() => onChange(to)}
			className="max-tablet:size-11"
		>
			{icon}
		</Button>
	);

	return (
		<div className={cn("flex items-center justify-between gap-4 text-meta", className)}>
			<p className="text-ink-2" aria-live="polite">
				{total === 0 ?
					"0 results"
				:	`${n(start + 1)} to ${n(Math.min(start + pageSize, total))} of ${n(total)}`}
			</p>
			{last > 1 && (
				<nav aria-label="Pages" className="flex items-center gap-0.5">
					{arrow("Previous page", current - 1, <ChevronLeft aria-hidden="true" />)}
					{places(current, last).map((place, i) =>
						place === 0 ?
							<span
								key={`gap-${i}`}
								aria-hidden="true"
								className="grid size-9 place-items-center text-ink-3 max-tablet:hidden"
							>
								…
							</span>
						:	<Button
								key={place}
								variant="ghost"
								size="icon"
								aria-label={`Page ${place}`}
								aria-current={place === current ? "page" : undefined}
								onClick={() => onChange(place)}
								className={cn(
									"w-auto min-w-9 px-2 text-meta max-tablet:hidden",
									place === current &&
										"bg-raised text-ink shadow-1 hover:bg-raised",
								)}
							>
								{n(place)}
							</Button>,
					)}
					{arrow("Next page", current + 1, <ChevronRight aria-hidden="true" />)}
				</nav>
			)}
		</div>
	);
};

export default Pagination;
