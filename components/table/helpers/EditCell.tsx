"use client";

import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Input } from "@/components/inputs/CustomInput";
import { Select } from "@/components/inputs/CustomSelect";
import { DecimalInput } from "@/components/inputs/DecimalInput";
import { readCell } from "@/components/table/helpers/cells";
import { cn } from "@/lib/utils";

const EditCell = <T extends TableRecord>({
	column,
	row,
	error,
	disabled,
	onChange,
}: EditCellProps<T>) => {
	const errorId = useId();
	const buttonRef = useRef<HTMLButtonElement>(null);
	const fieldRef = useRef<HTMLDivElement>(null);
	const [before, setBefore] = useState<{ value: unknown } | null>(null);
	const editing = !!before;

	useEffect(() => {
		if (!editing) return;
		const input = fieldRef.current?.querySelector("input");
		input?.focus();
		input?.select();
	}, [editing]);

	const { edit, header, align, id } = column;
	const value = readCell(column, row);
	const end = align === "end";

	const message = error && (
		<span id={errorId} className="block pt-0.5 text-meta whitespace-normal text-bad">
			{error}
		</span>
	);
	const shared = {
		className: "h-8 max-tablet:h-11",
		tone: error ? ("bad" as const) : ("default" as const),
		"aria-label": header,
		"aria-describedby": error ? errorId : undefined,
	};

	if (edit?.type === "select")
		return (
			<div className="w-full max-tablet:max-w-44">
				<Select
					{...shared}
					options={edit.options}
					value={value as string}
					disabled={disabled}
					onChange={onChange}
				/>
				{message}
			</div>
		);

	if (!before || disabled)
		return (
			<div className={cn("w-full max-tablet:max-w-44", end && "text-right")}>
				<button
					ref={buttonRef}
					type="button"
					data-edit={id}
					disabled={disabled}
					aria-describedby={shared["aria-describedby"]}
					onClick={() => setBefore({ value })}
					className={cn(
						"block h-8 w-full cursor-text truncate rounded-control border border-transparent px-2.5 transition-colors hover:border-line-strong disabled:cursor-default max-tablet:h-11 max-tablet:border-line-strong",
						end ? "text-right" : "text-left",
						error && "border-bad",
					)}
				>
					<span className="sr-only">Edit {header}: </span>
					{column.cell ? column.cell(row) : String(value ?? "") || "–"}
				</button>
				{message}
			</div>
		);

	const field = {
		...shared,
		onBlur: () => setBefore(null),
		onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
			if (e.key !== "Enter" && e.key !== "Escape") return;
			e.preventDefault();
			const cells = [
				...(e.currentTarget
					.closest("table")
					?.querySelectorAll<HTMLElement>(`[data-edit="${CSS.escape(id)}"]`) ?? []),
			];
			const here = e.currentTarget;
			const below = cells.find(
				(cell) => here.compareDocumentPosition(cell) & Node.DOCUMENT_POSITION_FOLLOWING,
			);
			if (e.key === "Escape") onChange(before.value);
			flushSync(() => setBefore(null));
			if (e.key === "Enter" && below) below.click();
			else buttonRef.current?.focus();
		},
	};

	return (
		<div ref={fieldRef} className="w-full max-tablet:max-w-44">
			{edit?.type === "decimal" ?
				<DecimalInput
					{...field}
					symbol={edit.symbol}
					unit={edit.unit}
					value={value as number | null}
					onChange={onChange}
				/>
			:	<Input
					{...field}
					value={String(value ?? "")}
					onChange={(e) => onChange(e.target.value)}
				/>
			}
			{message}
		</div>
	);
};

export default EditCell;
