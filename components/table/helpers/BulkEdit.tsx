"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/buttons/CustomButtons";
import { Input } from "@/components/inputs/CustomInput";
import { Select } from "@/components/inputs/CustomSelect";
import { DecimalInput } from "@/components/inputs/DecimalInput";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const BulkEdit = <T extends TableRecord>({
	columns,
	count,
	disabled,
	onApply,
}: BulkEditProps<T>) => {
	const [open, setOpen] = useState(false);
	const [columnId, setColumnId] = useState(columns[0].id);
	const [value, setValue] = useState<unknown>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string>();
	const change = (next: unknown) => {
		setValue(next);
		setError(undefined);
	};
	const { header, edit } = columns.find((column) => column.id === columnId) ?? columns[0];
	const rows = `${count.toLocaleString("en-IN")} ${count === 1 ? "row" : "rows"}`;
	const ready = edit?.type === "text" || value !== null;

	return (
		<Popover
			open={open}
			onOpenChange={(next) => {
				if (busy) return;
				setOpen(next);
				change(null);
			}}
		>
			<PopoverTrigger asChild>
				<Button
					size="sm"
					variant="ghost"
					disabled={disabled}
					className="text-ink max-tablet:h-11 max-tablet:px-2"
				>
					<Pencil aria-hidden="true" />
					Bulk update
				</Button>
			</PopoverTrigger>
			<PopoverContent
				side="top"
				sideOffset={12}
				aria-label={`Update ${rows}`}
				className="w-72 rounded-chip p-3 shadow-2 ring-line"
			>
				<form
					className="grid gap-2"
					onSubmit={async (e) => {
						e.preventDefault();
						e.stopPropagation();
						if (!ready || busy) return;
						setBusy(true);
						const problem = await onApply(columnId, value ?? "");
						setBusy(false);
						setError(problem);
						if (problem) return;
						setOpen(false);
						setValue(null);
					}}
				>
					{columns.length > 1 && (
						<Select
							aria-label="Column to change"
							options={columns.map(({ id, header }) => ({
								value: id,
								label: header,
							}))}
							value={columnId}
							onChange={(next) => {
								setColumnId(next);
								change(null);
							}}
						/>
					)}
					{edit?.type === "select" ?
						<Select
							aria-label={`New ${header}`}
							placeholder={`New ${header.toLowerCase()}`}
							options={edit.options}
							value={value as string | null}
							onChange={change}
						/>
					: edit?.type === "decimal" ?
						<DecimalInput
							key={columnId}
							aria-label={`New ${header}`}
							placeholder={`New ${header.toLowerCase()}`}
							symbol={edit.symbol}
							unit={edit.unit}
							value={value as number | null}
							onChange={change}
						/>
					:	<Input
							key={columnId}
							aria-label={`New ${header}`}
							placeholder={`New ${header.toLowerCase()}`}
							value={String(value ?? "")}
							onChange={(e) => change(e.target.value)}
						/>
					}
					{error && (
						<p role="alert" className="text-meta text-bad">
							{error}
						</p>
					)}
					<Button type="submit" loading={busy} disabled={!ready}>
						Update {rows}
					</Button>
				</form>
			</PopoverContent>
		</Popover>
	);
};

export default BulkEdit;
