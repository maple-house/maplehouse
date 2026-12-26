"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import { DateField } from "@/components/inputs/DatePicker";
import { formatMonth, todayInIndia } from "@/lib/helpers/date";
import { cn } from "@/lib/utils";

const MonthGrid = ({ value, min, max, onPick }: MonthGridProps) => {
	const thisMonth = todayInIndia().slice(0, 7);
	const first = min === "today" ? thisMonth : min;
	const last = max === "today" ? thisMonth : max;
	const allowed = (month: string) => (!first || month >= first) && (!last || month <= last);

	const start = value || (allowed(thisMonth) ? thisMonth : (last ?? first ?? thisMonth));
	const [year, setYear] = useState(Number(start.slice(0, 4)));

	const arrow = (step: 1 | -1) => {
		const next = year + step;
		const blocked = step < 0 ? !!first && `${next}-12` < first : !!last && `${next}-01` > last;
		const Icon = step < 0 ? ChevronLeft : ChevronRight;
		return (
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label={step < 0 ? "Previous year" : "Next year"}
				aria-disabled={blocked}
				className="aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
				onClick={() => !blocked && setYear(next)}
			>
				<Icon aria-hidden="true" />
			</Button>
		);
	};

	return (
		<div className="w-64 p-3">
			<div className="mb-2 flex items-center justify-between">
				{arrow(-1)}
				<span aria-live="polite" className="text-body font-medium tabular-nums">
					{year}
				</span>
				{arrow(1)}
			</div>
			<div className="grid grid-cols-3 gap-1">
				{Array.from({ length: 12 }, (_, i) => {
					const month = `${year}-${String(i + 1).padStart(2, "0")}`;
					const picked = month === value;
					return (
						<Button
							key={i}
							variant="ghost"
							autoFocus={month === start}
							aria-label={formatMonth(month)}
							aria-pressed={picked}
							aria-current={month === thisMonth ? "date" : undefined}
							disabled={!allowed(month)}
							onClick={() => onPick(month)}
							className={cn(
								"h-10 px-0 font-normal text-ink focus-visible:border-info focus-visible:ring-info/30 aria-[current=date]:bg-sunk tablet:h-9",
								picked && "bg-ink! text-board!",
							)}
						>
							{formatMonth(month, "short").split(" ")[0]}
						</Button>
					);
				})}
			</div>
		</div>
	);
};

const MonthPicker = ({
	value,
	onChange,
	min,
	max,
	placeholder = "Select a month",
	...props
}: MonthPickerProps) => {
	const [open, setOpen] = useState(false);

	return (
		<DateField
			open={open}
			onOpenChange={setOpen}
			text={value ? formatMonth(value) : ""}
			placeholder={placeholder}
			{...props}
		>
			<MonthGrid
				value={value}
				min={min}
				max={max}
				onPick={(month) => {
					onChange?.(month);
					setOpen(false);
				}}
			/>
		</DateField>
	);
};

export { MonthPicker };
