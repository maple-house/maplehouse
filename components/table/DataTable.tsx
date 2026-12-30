"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Archive, ArrowDown, ArrowUp, ArrowUpDown, SearchX, Trash2 } from "lucide-react";
import { Button } from "@/components/buttons/CustomButtons";
import ConfirmDialog from "@/components/dialog/ConfirmDialog";
import EmptyState from "@/components/empty-state/EmptyState";
import { Checkbox } from "@/components/inputs/CustomCheckbox";
import { SearchBox } from "@/components/inputs/SearchBox";
import Menu from "@/components/menu/Menu";
import Pagination from "@/components/pagination/Pagination";
import ActionBar from "@/components/table/helpers/ActionBar";
import BulkEdit from "@/components/table/helpers/BulkEdit";
import { columnWidth, menuEdge, pinnedEdge, readCell } from "@/components/table/helpers/cells";
import ColumnChooser from "@/components/table/helpers/ColumnChooser";
import FilterBar from "@/components/table/helpers/FilterBar";
import HeadCell from "@/components/table/helpers/HeadCell";
import { useColumnLayout } from "@/hooks/table/useColumnLayout";
import { applyTableQuery, EMPTY_QUERY } from "@/lib/helpers/table-query";
import { cn } from "@/lib/utils";
import BodyRow from "@/components/table/helpers/BodyRow";

const MENU_WIDTH = 48;

type Edits<T extends TableRecord> = Map<T["id"], { row: T; values: Partial<T> }>;

const withEdits = <T extends TableRecord>(
	old: Edits<T>,
	rows: T[],
	columnId: string,
	value: unknown,
) => {
	const next = new Map(old);
	for (const row of rows) {
		const values = { ...old.get(row.id)?.values, [columnId]: value } as Partial<T>;
		if (value === row[columnId as keyof T]) delete values[columnId as keyof T];
		if (Object.keys(values).length) next.set(row.id, { row, values });
		else next.delete(row.id);
	}
	return next;
};

const DataTable = <T extends TableRecord>({
	"aria-label": label,
	id,
	columns,
	rows: given,
	query: urlQuery,
	onQueryChange,
	pending = false,
	total: givenTotal,
	pageSize = 20,
	search,
	filters = [],
	rowMenu,
	bulkActions,
	onArchive,
	onDelete,
	expand,
	onSave,
	editCells = false,
	empty,
	maxHeight = "70dvh",
	className,
}: DataTableProps<T>) => {
	const rootRef = useRef<HTMLDivElement>(null);
	const scrollRef = useRef<HTMLDivElement>(null);
	const [ownQuery, setOwnQuery] = useState(EMPTY_QUERY);
	const query = urlQuery ?? ownQuery;
	const [review, setReview] = useState<T[] | null>(null);
	const change = (next: Partial<TableQuery>) => {
		setReview(null);
		(onQueryChange ?? setOwnQuery)({ ...query, page: 1, ...next });
	};

	const { rows: pageRows, total } = useMemo(
		() =>
			urlQuery ?
				{ rows: given, total: givenTotal ?? given.length }
			:	applyTableQuery(
					given,
					ownQuery,
					pageSize,
					columns.map((column) => column.id),
					(row, columnId) => {
						const column = columns.find((c) => c.id === columnId);
						return column ? readCell(column, row) : row[columnId as keyof T];
					},
				),
		[urlQuery, given, givenTotal, ownQuery, pageSize, columns],
	);

	const rows = review ?? pageRows;

	// Columns
	const layout = useColumnLayout(id, columns);
	const { visible } = layout;
	const titleId = columns[0].id;
	const [drag, setDrag] = useState<{ id: string; width: number } | null>(null);
	const widthOf = (column: TableColumn<T>) =>
		drag?.id === column.id ? drag.width : (layout.widths[column.id] ?? columnWidth(column));
	const editable = onSave ? columns.filter((column) => column.edit) : [];
	const selectable = !!(bulkActions || onArchive || onDelete || editable.length);
	const lead =
		selectable && expand ? 76
		: selectable || expand ? 44
		: 0;
	const pinCount = visible.filter((column) => layout.pins.includes(column.id)).length;
	const lefts = visible.map((_, i) =>
		visible.slice(0, i).reduce((sum, column) => sum + widthOf(column), lead),
	);
	const width =
		visible.reduce((sum, column) => sum + widthOf(column), lead) + (rowMenu ? MENU_WIDTH : 0);

	const [view, setView] = useState(Infinity);
	const sticky = visible
		.slice(0, pinCount)
		.filter((column, i) => lefts[i] + widthOf(column) <= view * 0.6).length;
	const grow = visible.findIndex(
		(column, i) => i >= pinCount && !layout.widths[column.id] && drag?.id !== column.id,
	);

	const markEdges = () => {
		const box = scrollRef.current;
		rootRef.current?.toggleAttribute("data-scrolled", !!box && box.scrollLeft > 0);
		rootRef.current?.toggleAttribute(
			"data-more",
			!!box && box.scrollLeft + box.clientWidth < box.scrollWidth - 1,
		);
	};

	useEffect(() => {
		const box = scrollRef.current;
		if (!box) return;
		const observer = new ResizeObserver(() => {
			setView(box.clientWidth);
			rootRef.current?.style.setProperty("--bar", `${box.offsetWidth - box.clientWidth}px`);
			markEdges();
		});
		observer.observe(box);
		observer.observe(box.firstElementChild!);
		return () => observer.disconnect();
	}, []);

	const place = JSON.stringify(query);
	useEffect(() => {
		scrollRef.current?.scrollTo({ top: 0 });
	}, [place]);

	const scope = JSON.stringify([query.search, query.filters]);
	const [selection, setSelection] = useState({ scope, rows: new Map<T["id"], T>() });
	const selected = selection.scope === scope ? selection.rows : new Map<T["id"], T>();
	const select = useCallback(
		(changed: T[], on: boolean) =>
			setSelection((old) => {
				const rows = new Map(old.scope === scope ? old.rows : []);
				for (const row of changed) {
					if (on) rows.set(row.id, row);
					else rows.delete(row.id);
				}
				return { scope, rows };
			}),
		[scope],
	);
	const selectOne = useCallback((row: T, on: boolean) => select([row], on), [select]);
	const clearSelection = () => select([...selected.values()], false);
	const pickedCount = `${selected.size.toLocaleString("en-IN")} ${selected.size === 1 ? "row" : "rows"}`;
	const onPage = rows.filter((row) => selected.has(row.id)).length;

	const [opened, setOpened] = useState(new Set<T["id"]>());
	const toggleOpen = useCallback(
		(rowId: T["id"]) =>
			setOpened((old) => {
				const next = new Set(old);
				if (!next.delete(rowId)) next.add(rowId);
				return next;
			}),
		[],
	);

	const [edits, setEdits] = useState<Edits<T>>(new Map());
	const [saving, setSaving] = useState(false);
	const [failed, setFailed] = useState(false);
	const edit = useCallback(
		(row: T, columnId: string, value: unknown) =>
			setEdits((old) => withEdits(old, [row], columnId, value)),
		[setEdits],
	);
	const changes = [...edits.values()];
	const cellCount = changes.reduce((sum, { values }) => sum + Object.keys(values).length, 0);
	const wrongRows = changes
		.filter(({ row, values }) =>
			columns.some((column) => column.check?.({ ...row, ...values })),
		)
		.map(({ row }) => row);
	const wrong = wrongRows.length;

	const save = async () => {
		setSaving(true);
		setFailed(false);
		try {
			await onSave?.(changes.map(({ row, values }) => ({ id: row.id, values })));
			setEdits(new Map());
			setReview(null);
			clearSelection();
		} catch {
			setFailed(true);
		}
		setSaving(false);
	};

	const nameRows = (list: T[]) => {
		const names = list.slice(0, 3).map((row) => String(readCell(columns[0], row)));
		const more = list.length - names.length;
		return names.join(", ") + (more ? ` and ${more.toLocaleString("en-IN")} more` : "");
	};

	const removePicked = async (action: (ids: T["id"][]) => Promise<void>) => {
		const ids = [...selected.keys()];
		await action(ids);
		// Their unsaved edits go with them
		setEdits((old) => new Map([...old].filter(([rowId]) => !ids.includes(rowId))));
		setReview(null);
		clearSelection();
	};

	const bulkUpdate = async (columnId: string, value: unknown) => {
		const picked = [...selected.values()];
		if (editCells) {
			setEdits((old) => withEdits(old, picked, columnId, value));
			return;
		}
		const updates = [...withEdits<T>(new Map(), picked, columnId, value).values()];
		// A row that was already wrong in another column does not stop the update
		const problems = updates.flatMap(({ row, values }) => {
			const problem = columns
				.map(
					(c) =>
						(c.id === columnId || !c.check?.(row)) && c.check?.({ ...row, ...values }),
				)
				.find(Boolean);
			return problem ? [{ problem, row }] : [];
		});
		if (problems.length) {
			return `${problems[0].problem}: ${nameRows(problems.map(({ row }) => row))}. Nothing was updated.`;
		}
		setSaving(true);
		try {
			if (updates.length)
				await onSave?.(updates.map(({ row, values }) => ({ id: row.id, values })));
			clearSelection();
		} catch {
			return "Not saved. Try again.";
		} finally {
			setSaving(false);
		}
	};

	const unsaved = cellCount > 0;
	useEffect(() => {
		if (!unsaved) return;
		const warn = (e: BeforeUnloadEvent) => e.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [unsaved]);

	const sortable = columns.filter((column) => column.sortable);
	const narrowed = !!query.search || Object.keys(query.filters).length > 0;

	return (
		<div ref={rootRef} className={cn("group/table grid min-w-0 gap-3", className)}>
			<div className="flex flex-wrap items-center gap-2">
				{search && (
					<SearchBox
						value={query.search}
						onChange={(text) => change({ search: text })}
						placeholder={search}
						shortcut="/"
						className="w-full max-tablet:h-11 tablet:w-64"
					/>
				)}
				<FilterBar
					filters={filters}
					value={query.filters}
					onChange={(next) => change({ filters: next })}
				/>
				<div className="ml-auto flex gap-2">
					{sortable.length > 0 && (
						<Menu
							trigger={
								<Button variant="secondary" className="h-11 tablet:hidden">
									<ArrowUpDown aria-hidden="true" />
									Sort
								</Button>
							}
							items={sortable.map((column) => {
								const on = query.sort?.id === column.id;
								const desc = on && !query.sort?.desc;
								return {
									label: column.header,
									icon:
										!on ? <ArrowUpDown className="opacity-40" />
										: query.sort?.desc ? <ArrowDown />
										: <ArrowUp />,
									onSelect: () => change({ sort: { id: column.id, desc } }),
								};
							})}
						/>
					)}
					<ColumnChooser
						columns={columns}
						pins={layout.pins}
						hidden={layout.hidden}
						onPin={layout.togglePin}
						onHide={layout.toggleHidden}
						onReset={layout.reset}
					/>
				</div>
			</div>

			<div className="relative min-w-0 rounded-panel bg-sunk p-1">
				<div
					ref={scrollRef}
					onScroll={markEdges}
					style={{ "--max": maxHeight } as React.CSSProperties}
					className="@container rounded-chip tablet:max-h-(--max) tablet:overflow-auto tablet:overscroll-x-contain"
				>
					<table
						role="table"
						aria-label={label}
						aria-busy={pending}
						style={
							{
								"--width": `${width}px`,
								...Object.fromEntries(
									lefts.map((left, i) => [`--left-${i}`, `${left}px`]),
								),
							} as React.CSSProperties
						}
						className="block w-full border-separate border-spacing-0 text-body tablet:table tablet:w-[max(100%,var(--width))] tablet:table-fixed"
					>
						<colgroup className="max-tablet:hidden">
							{lead > 0 && <col style={{ width: lead }} />}
							{visible.map((column, i) => (
								<col
									key={column.id}
									style={i === grow ? undefined : { width: widthOf(column) }}
								/>
							))}
							{grow < 0 && <col />}
							{rowMenu && <col style={{ width: MENU_WIDTH }} />}
						</colgroup>
						<thead role="rowgroup" className="max-tablet:hidden">
							<tr role="row">
								{lead > 0 && (
									<th
										role="columnheader"
										className={cn(
											"sticky top-0 left-0 z-30 h-9 bg-sunk px-3 text-left",
											sticky === 0 && pinnedEdge,
										)}
									>
										{selectable ?
											<Checkbox
												aria-label="Select all on this page"
												value={
													onPage === 0 ? false
													: onPage === rows.length ?
														true
													:	"indeterminate"
												}
												onChange={(on) => select(rows, on)}
											/>
										:	<span className="sr-only">Details</span>}
									</th>
								)}
								{visible.map((column, i) => (
									<HeadCell
										key={column.id}
										column={column}
										index={i}
										sticky={sticky}
										sort={query.sort}
										onSort={(sort) => change({ sort })}
										pinned={layout.pins.includes(column.id)}
										onPin={() => layout.togglePin(column.id)}
										onHide={
											column.id === titleId ?
												undefined
											:	() => layout.toggleHidden(column.id)
										}
										onResize={(next, done) => {
											setDrag(
												done || !next ? null : (
													{ id: column.id, width: next }
												),
											);
											if (done) layout.setWidth(column.id, next);
										}}
									/>
								))}
								{grow < 0 && (
									<th role="presentation" className="sticky top-0 z-20 bg-sunk" />
								)}
								{rowMenu && (
									<th
										role="columnheader"
										className={cn(
											"sticky top-0 right-0 z-30 bg-sunk",
											menuEdge,
										)}
									>
										<span className="sr-only">Actions</span>
									</th>
								)}
							</tr>
						</thead>
						<tbody
							role="rowgroup"
							className={cn(
								"block transition-opacity tablet:table-row-group",
								pending && "opacity-60",
							)}
						>
							{rows.map((row) => (
								<BodyRow
									key={row.id}
									row={row}
									draft={edits.get(row.id)?.values}
									columns={visible}
									titleId={titleId}
									sticky={sticky}
									filler={grow < 0}
									selectable={selectable}
									selected={selected.has(row.id)}
									open={opened.has(row.id)}
									locked={saving}
									rowMenu={rowMenu}
									expand={expand}
									onSelect={selectOne}
									onOpen={toggleOpen}
									onEdit={onSave && editCells ? edit : undefined}
								/>
							))}
							{rows.length === 0 && (
								<tr role="row" className="block tablet:table-row">
									<td
										role="cell"
										colSpan={visible.length + 3}
										className="block rounded-chip bg-board tablet:table-cell"
									>
										<div className="tablet:sticky tablet:left-0 tablet:w-[100cqw]">
											{!narrowed && total === 0 && empty ?
												empty
											:	<EmptyState
													variant="table"
													icon={<SearchX />}
													title={
														total > 0 ? "This page is empty" : (
															"Nothing found"
														)
													}
													action={
														total > 0 ?
															<Button
																variant="secondary"
																onClick={() => change({})}
															>
																Go to the first page
															</Button>
														: narrowed ?
															<Button
																variant="secondary"
																onClick={() =>
																	change({
																		search: "",
																		filters: {},
																	})
																}
															>
																Clear search and filters
															</Button>
														:	null
													}
												/>
											}
										</div>
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
				{/* Rounds the top of the white area, whatever is scrolled under it */}
				{[
					"left-1 bg-[radial-gradient(circle_at_100%_100%,transparent_13.5px,var(--sunk)_14px)]",
					"right-[calc(0.25rem+var(--bar,0px))] bg-[radial-gradient(circle_at_0_100%,transparent_13.5px,var(--sunk)_14px)]",
				].map((corner) => (
					<span
						key={corner}
						aria-hidden="true"
						className={cn(
							"pointer-events-none absolute top-10 z-10 size-3.5 max-tablet:hidden",
							corner,
						)}
					/>
				))}
				<Pagination
					page={review ? 1 : query.page}
					pageSize={review ? rows.length : pageSize}
					total={review ? rows.length : total}
					onChange={(page) => change({ page })}
					className="min-h-11 pt-1 pr-1 pl-3"
				/>
			</div>

			{(selected.size > 0 || unsaved || review) && (
				<div className="pointer-events-none sticky bottom-4 z-40 grid justify-items-center gap-2">
					{selected.size > 0 && (
						<ActionBar text="selected" count={selected.size} onClear={clearSelection}>
							{editable.length > 0 && (
								<BulkEdit
									columns={editable}
									count={selected.size}
									disabled={saving}
									onApply={bulkUpdate}
								/>
							)}
							{bulkActions?.map(({ label, icon, danger, onSelect }) => (
								<Button
									key={label}
									size="sm"
									variant="ghost"
									onClick={() => onSelect([...selected.keys()], clearSelection)}
									className={
										danger ?
											"text-bad hover:bg-bad-soft hover:text-bad max-tablet:h-11 max-tablet:px-2"
										:	"text-ink max-tablet:h-11 max-tablet:px-2"
									}
								>
									{icon}
									{label}
								</Button>
							))}
							{onArchive && (
								<ConfirmDialog
									trigger={
										<Button
											size="sm"
											variant="ghost"
											disabled={saving}
											className="text-ink max-tablet:h-11 max-tablet:px-2"
										>
											<Archive aria-hidden="true" />
											Archive
										</Button>
									}
									title={`Archive ${pickedCount}?`}
									description={`${nameRows([...selected.values()])} will be archived.`}
									confirmLabel="Archive"
									onConfirm={() => removePicked(onArchive)}
								/>
							)}
							{onDelete && (
								<ConfirmDialog
									danger
									trigger={
										<Button
											size="sm"
											variant="ghost"
											disabled={saving}
											className="text-bad hover:bg-bad-soft hover:text-bad max-tablet:h-11 max-tablet:px-2"
										>
											<Trash2 aria-hidden="true" />
											Delete
										</Button>
									}
									title={`Delete ${pickedCount}?`}
									description={`${nameRows([...selected.values()])} will be deleted. This can’t be undone.`}
									confirmLabel="Delete"
									onConfirm={() => removePicked(onDelete)}
								/>
							)}
						</ActionBar>
					)}
					{(unsaved || review) && (
						<ActionBar
							tone={failed || wrong ? "bad" : "default"}
							text={
								failed ? "Not saved. Try again"
								: wrong ?
									`${wrong} ${wrong === 1 ? "row needs" : "rows need"} fixing`
								:	`${cellCount} unsaved ${cellCount === 1 ? "change" : "changes"}`
							}
						>
							<Button
								size="sm"
								variant="ghost"
								disabled={saving}
								onClick={() => {
									setEdits(new Map());
									setFailed(false);
									setReview(null);
								}}
							>
								Discard
							</Button>
							<Button
								size="sm"
								variant="secondary"
								onClick={() =>
									setReview(
										review ? null
										: wrong ? wrongRows
										: changes.map(({ row }) => row),
									)
								}
							>
								{review ?
									"Back to all"
								: wrong ?
									"Show them"
								:	"Review"}
							</Button>
							<Button
								size="sm"
								variant="save"
								loading={saving}
								disabled={wrong > 0 || !unsaved}
								onClick={save}
							>
								Save
							</Button>
						</ActionBar>
					)}
				</div>
			)}
		</div>
	);
};

export default DataTable;
