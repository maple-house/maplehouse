"use client";

import { memo } from "react";
import { ChevronRight, EllipsisVertical } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import { Checkbox } from "@/components/inputs/CustomCheckbox";
import Menu from "@/components/menu/Menu";
import { menuEdge, pinnedEdge, readCell, stickyCell } from "@/components/table/helpers/cells";
import EditCell from "@/components/table/helpers/EditCell";
import { cn } from "@/lib/utils";

const cellBase =
	"tablet:h-13 tablet:border-b tablet:border-line tablet:bg-board tablet:px-3 tablet:py-1.5 tablet:transition-colors tablet:group-last/row:border-b-0 tablet:group-hover/row:bg-canvas tablet:group-data-selected/row:bg-lagoon-soft";

const BodyRow = <T extends TableRecord>({
	row: original,
	draft,
	columns,
	titleId,
	sticky,
	filler,
	selectable,
	selected,
	open,
	locked,
	rowMenu,
	expand,
	onSelect,
	onOpen,
	onEdit,
}: TableRowProps<T>) => {
	const row = draft ? { ...original, ...draft } : original;
	const title = columns.find((column) => column.id === titleId);
	const name = String((title && readCell(title, row)) ?? original.id);
	const lead = selectable || !!expand;

	return (
		<>
			<tr
				role="row"
				data-selected={selected || undefined}
				className="group/row flex flex-wrap items-center gap-x-3 gap-y-2 rounded-chip bg-board p-4 data-selected:bg-lagoon-soft max-tablet:mb-1 tablet:table-row"
			>
				{lead && (
					<td
						role="cell"
						className={cn(
							cellBase,
							"order-1 tablet:sticky tablet:left-0 tablet:z-10",
							sticky === 0 && pinnedEdge,
						)}
					>
						<div className="flex items-center gap-2">
							{selectable && (
								<Checkbox
									aria-label={`Select ${name}`}
									value={selected}
									onChange={(on) => onSelect(original, on)}
								/>
							)}
							{expand && (
								<button
									type="button"
									aria-label={`Details of ${name}`}
									aria-expanded={open}
									onClick={() => onOpen(original.id)}
									className="grid size-6 cursor-pointer place-items-center rounded-md text-ink-3 hover:bg-sunk hover:text-ink max-tablet:size-11"
								>
									<ChevronRight
										aria-hidden="true"
										className={cn(
											"size-4 transition-[rotate] duration-200",
											open && "rotate-90",
										)}
									/>
								</button>
							)}
						</div>
					</td>
				)}
				{columns.map((column, i) => {
					const { style, className } = stickyCell(i, sticky);
					const isTitle = column.id === titleId;
					const Cell = isTitle ? "th" : "td";
					const value = readCell(column, row);
					const text =
						column.edit?.type === "select" ?
							(column.edit.options.find((o) => o.value === value)?.label ?? value)
						:	value;
					const changed =
						!!column.edit && !!draft && value !== readCell(column, original);

					return (
						<Cell
							key={column.id}
							role={isTitle ? "rowheader" : "cell"}
							scope={isTitle ? "row" : undefined}
							data-label={column.header}
							style={style}
							className={cn(
								cellBase,
								"text-left font-normal",
								isTitle ? "order-2 min-w-0 flex-1" : (
									"order-4 flex basis-full items-center justify-between gap-4 before:shrink-0 before:text-meta before:text-ink-3 before:content-[attr(data-label)] tablet:table-cell tablet:before:hidden"
								),
								column.align === "end" && "tablet:text-right",
								className && "tablet:z-10",
								className,
								changed &&
									"tablet:bg-warn-soft tablet:group-hover/row:bg-warn-soft tablet:group-data-selected/row:bg-warn-soft",
							)}
						>
							{column.edit && onEdit ?
								<EditCell
									column={column}
									row={row}
									error={draft && column.check?.(row)}
									disabled={locked}
									onChange={(next) => onEdit(original, column.id, next)}
								/>
							:	<div className="min-w-0 max-tablet:text-right max-tablet:in-[th]:text-left tablet:truncate">
									{column.cell ? column.cell(row) : String(text ?? "") || "–"}
								</div>
							}
						</Cell>
					);
				})}
				{filler && <td role="presentation" className={cn(cellBase, "max-tablet:hidden")} />}
				{rowMenu && (
					<td
						role="cell"
						className={cn(
							cellBase,
							"order-3 tablet:sticky tablet:right-0 tablet:z-10 tablet:px-1.5",
							menuEdge,
						)}
					>
						<Menu
							trigger={
								<Button
									variant="ghost"
									size="icon"
									aria-label={`Actions for ${name}`}
									className="max-tablet:size-11"
								>
									<EllipsisVertical aria-hidden="true" />
								</Button>
							}
							items={rowMenu(row)}
						/>
					</td>
				)}
			</tr>
			{open && expand && (
				<tr role="row" className="block max-tablet:mb-1 tablet:table-row">
					<td
						role="cell"
						colSpan={columns.length + Number(lead) + Number(filler) + Number(!!rowMenu)}
						className="block p-0 tablet:table-cell tablet:border-b tablet:border-line tablet:bg-canvas"
					>
						{/* Stays in view while the table scrolls sideways */}
						<div className="animate-in p-4 duration-200 fade-in max-tablet:rounded-chip max-tablet:bg-board tablet:sticky tablet:left-0 tablet:w-[100cqw]">
							{expand(row)}
						</div>
					</td>
				</tr>
			)}
		</>
	);
};

export default memo(BodyRow) as typeof BodyRow;
