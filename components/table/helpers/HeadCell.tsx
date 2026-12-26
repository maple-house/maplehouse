"use client";

import { ArrowUp, ChevronDown, EyeOff, MoveHorizontal, Pin, PinOff } from "lucide-react";
import Menu from "@/components/menu/Menu";
import { columnWidth, stickyCell } from "@/components/table/helpers/cells";
import { cn } from "@/lib/utils";

const MIN = 80;
const MAX = 640;
const clamp = (width: number) => Math.round(Math.min(MAX, Math.max(MIN, width)));

const HeadCell = <T extends TableRecord>({
	column,
	index,
	sticky,
	sort,
	onSort,
	pinned,
	onPin,
	onHide,
	onResize,
}: TableHeadCellProps<T>) => {
	const { id, header, align, sortable } = column;
	const direction =
		sort?.id !== id ? undefined
		: sort.desc ? "descending"
		: "ascending";
	const { style, className } = stickyCell(index, sticky);

	const startResize = (e: React.PointerEvent<HTMLElement>) => {
		if (e.button !== 0) return;
		e.preventDefault();
		const handle = e.currentTarget;
		const from = e.clientX;
		const width = handle.closest("th")!.offsetWidth;
		let next = width;
		const move = (event: PointerEvent) => {
			next = clamp(width + event.clientX - from);
			onResize(next, false);
		};
		const stop = () => {
			handle.removeEventListener("pointermove", move);
			handle.removeEventListener("lostpointercapture", stop);
			if (next !== width) onResize(next, true);
		};
		handle.setPointerCapture(e.pointerId);
		handle.addEventListener("pointermove", move);
		handle.addEventListener("lostpointercapture", stop);
	};

	return (
		<th
			role="columnheader"
			scope="col"
			aria-sort={direction}
			style={style}
			className={cn(
				"group/head sticky top-0 h-9 bg-sunk px-3 text-left text-meta text-ink-3",
				index < sticky ? "z-30" : "z-20",
				className,
			)}
		>
			<div className={cn("flex items-center gap-0.5", align === "end" && "flex-row-reverse")}>
				{sortable ?
					<button
						type="button"
						onClick={() =>
							onSort(
								!direction ? { id, desc: false }
								: direction === "ascending" ? { id, desc: true }
								: null,
							)
						}
						className={cn(
							"flex min-w-0 cursor-pointer items-center gap-1 rounded-sm hover:text-ink",
							direction && "text-ink",
							align === "end" && "flex-row-reverse",
						)}
					>
						<span className="truncate">{header}</span>
						<ArrowUp
							aria-hidden="true"
							className={cn(
								"size-3.5 shrink-0 transition-[rotate,opacity] duration-200",
								direction === "descending" && "rotate-180",
								!direction && "opacity-0 group-hover/head:opacity-50",
							)}
						/>
					</button>
				:	<span className="truncate">{header}</span>}
				<Menu
					align={align === "end" ? "end" : "start"}
					trigger={
						<button
							type="button"
							aria-label={`${header} column options`}
							className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-sm opacity-0 group-hover/head:opacity-100 hover:bg-line-strong hover:text-ink focus-visible:opacity-100 data-open:opacity-100 pointer-coarse:opacity-100"
						>
							<ChevronDown aria-hidden="true" className="size-3.5" />
						</button>
					}
					items={[
						{
							label: pinned ? "Unpin" : "Pin to start",
							icon: pinned ? <PinOff /> : <Pin />,
							onSelect: onPin,
						},
						...(onHide ?
							[{ label: "Hide column", icon: <EyeOff />, onSelect: onHide }]
						:	[]),
						{
							label: "Reset width",
							icon: <MoveHorizontal />,
							onSelect: () => onResize(undefined, true),
						},
					]}
				/>
			</div>
			<span
				role="separator"
				aria-orientation="vertical"
				aria-label={`Resize ${header}`}
				aria-valuemin={MIN}
				aria-valuemax={MAX}
				aria-valuenow={columnWidth(column)}
				tabIndex={0}
				onPointerDown={startResize}
				onDoubleClick={() => onResize(undefined, true)}
				onKeyDown={(e) => {
					const step = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
					if (!step) return;
					e.preventDefault();
					onResize(clamp(e.currentTarget.closest("th")!.offsetWidth + step), true);
				}}
				className="absolute inset-y-0 right-0 z-10 w-2 cursor-col-resize touch-none after:absolute after:inset-y-2.5 after:right-0 after:w-px after:bg-line-strong hover:after:inset-y-1 hover:after:w-0.5 hover:after:bg-ink-3 active:after:bg-info"
			/>
		</th>
	);
};

export default HeadCell;
