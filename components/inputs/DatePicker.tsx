"use client";

import { useState } from "react";
import { PatternFormat } from "react-number-format";
import { CalendarDays } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	inputVariants,
} from "@/components/inputs/CustomInput";
import {
	dateToDay,
	dayToDate,
	dayToTyped,
	formatDay,
	isDay,
	todayInIndia,
	typedToDay,
} from "@/lib/helpers/date";
import { cn } from "@/lib/utils";

const dayLimits = (min?: string, max?: string) => {
	const today = todayInIndia();
	const year = Number(today.slice(0, 4));
	return {
		today,
		first: min === "today" ? today : (min ?? `${year - 10}-01-01`),
		last: max === "today" ? today : (max ?? `${year + 30}-12-31`),
	};
};

const DayGrid = ({ from, to, min, max, dropdown, onPick }: DayGridProps) => {
	const { today, first, last } = dayLimits(min, max);

	const month =
		from ??
		(last < today ? last
		: first > today ? first
		: today);

	return (
		<Calendar
			autoFocus
			mode="range"
			captionLayout={dropdown ? "dropdown" : "label"}
			today={dayToDate(today)}
			defaultMonth={dayToDate(month)}
			startMonth={dayToDate(first)}
			endMonth={dayToDate(last)}
			disabled={[{ before: dayToDate(first) }, { after: dayToDate(last) }]}
			selected={
				from ? { from: dayToDate(from), to: to ? dayToDate(to) : undefined } : undefined
			}
			onSelect={(_, day) => onPick(dateToDay(day))}
			className="p-3 [--cell-size:--spacing(10)] [--primary-foreground:var(--board)] [--primary:var(--ink)] [--ring:var(--info)] tablet:[--cell-size:--spacing(9)]"
		/>
	);
};

const DateField = ({
	id,
	open,
	onOpenChange,
	text,
	placeholder,
	onBlur,
	size,
	tone,
	className,
	children,
	...props
}: DateFieldProps) => {
	return (
		<Popover open={open} onOpenChange={onOpenChange}>
			<PopoverTrigger asChild>
				<button
					type="button"
					id={id}
					aria-labelledby={id && `${id}-label ${id}-value`}
					aria-invalid={tone === "bad" || undefined}
					onBlur={() => {
						if (!open) onBlur?.();
					}}
					className={cn(
						inputVariants({ size, tone }),
						"flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-input text-base transition-colors outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
						tone === "bad" && "border-bad",
						className,
					)}
					{...props}
				>
					<span
						id={id && `${id}-value`}
						className={cn("truncate", !text && "text-ink-3")}
					>
						{text || placeholder}
					</span>
					<CalendarDays aria-hidden="true" className="size-4 shrink-0 text-ink-3" />
				</button>
			</PopoverTrigger>
			<PopoverContent
				align="start"
				aria-label="Calendar"
				className="w-auto rounded-chip p-0 shadow-2 ring-line"
				onInteractOutside={() => onBlur?.()}
			>
				{children}
			</PopoverContent>
		</Popover>
	);
};

const TypedDateField = ({
	id,
	name,
	ref,
	open,
	onOpenChange,
	value,
	onChange,
	min,
	max,
	onBlur,
	size,
	tone,
	className,
	disabled,
	placeholder = "dd/mm/yyyy",
	children,
	...props
}: TypedDateFieldProps) => {
	const bad = tone === "bad" || /^\d\d\/\d\d\/\d{4}$/.test(value ?? "");

	return (
		<Popover open={open} onOpenChange={onOpenChange}>
			<PopoverAnchor asChild>
				<InputGroup
					size={size}
					tone={bad ? "bad" : tone}
					className={className}
					onBlur={(e) => {
						if (!open && !e.currentTarget.contains(e.relatedTarget)) onBlur?.();
					}}
				>
					<PatternFormat
						customInput={InputGroupInput}
						format="##/##/####"
						id={id}
						name={name}
						getInputRef={ref}
						inputMode="numeric"
						autoComplete="off"
						placeholder={placeholder}
						disabled={disabled}
						value={value && isDay(value) ? dayToTyped(value) : (value ?? "")}
						onValueChange={({ formattedValue }, { event }) => {
							if (!event) return;
							const day = typedToDay(formattedValue);
							const { first, last } = dayLimits(min, max);
							onChange?.(day && day >= first && day <= last ? day : formattedValue);
						}}
						aria-invalid={bad || undefined}
						className="pl-3"
						{...props}
					/>
					<InputGroupAddon align="inline-end">
						<PopoverTrigger asChild>
							<InputGroupButton
								size="icon-xs"
								aria-label="Open calendar"
								disabled={disabled}
								className="cursor-pointer"
							>
								<CalendarDays className="size-4 text-ink-3" />
							</InputGroupButton>
						</PopoverTrigger>
					</InputGroupAddon>
				</InputGroup>
			</PopoverAnchor>
			<PopoverContent
				align="start"
				aria-label="Calendar"
				className="w-auto rounded-chip p-0 shadow-2 ring-line"
				onInteractOutside={() => onBlur?.()}
			>
				{children}
			</PopoverContent>
		</Popover>
	);
};

const DatePicker = ({
	variant = "default",
	value,
	onChange,
	min,
	max,
	placeholder,
	...props
}: DatePickerProps) => {
	const [open, setOpen] = useState(false);
	const day = value && isDay(value) ? value : undefined;

	const grid = (
		<DayGrid
			from={day}
			to={day}
			min={min}
			max={max}
			dropdown={variant !== "default"}
			onPick={(next) => {
				onChange?.(next);
				setOpen(false);
			}}
		/>
	);

	if (variant === "input") {
		return (
			<TypedDateField
				open={open}
				onOpenChange={setOpen}
				value={value}
				onChange={onChange}
				min={min}
				max={max}
				placeholder={placeholder}
				{...props}
			>
				{grid}
			</TypedDateField>
		);
	}

	return (
		<DateField
			open={open}
			onOpenChange={setOpen}
			text={day ? formatDay(day) : ""}
			placeholder={placeholder ?? "Select a date"}
			{...props}
		>
			{grid}
		</DateField>
	);
};

const DateRangePicker = ({
	variant = "default",
	value,
	onChange,
	min,
	max,
	placeholder = "Select dates",
	...props
}: DateRangePickerProps) => {
	const [open, setOpen] = useState(false);
	const [start, setStart] = useState<string>();

	return (
		<DateField
			open={open}
			onOpenChange={(next) => {
				setStart(undefined);
				setOpen(next);
			}}
			text={value ? `${formatDay(value.from)} – ${formatDay(value.to)}` : ""}
			placeholder={placeholder}
			{...props}
		>
			<DayGrid
				from={start ?? value?.from}
				to={start ? undefined : value?.to}
				min={min}
				max={max}
				dropdown={variant === "dropdown"}
				onPick={(day) => {
					if (!start) return setStart(day);
					onChange?.(day < start ? { from: day, to: start } : { from: start, to: day });
					setStart(undefined);
					setOpen(false);
				}}
			/>
			<p role="status" className="px-4 pb-3 text-meta text-ink-3">
				{start ? `From ${formatDay(start)}. Now pick the last day.` : "Pick the first day."}
			</p>
		</DateField>
	);
};

export { DateField, DatePicker, DateRangePicker };
