import type { ReactElement, ReactNode } from "react";

declare global {
	type TableQuery = {
		search: string;
		sort: { id: string; desc: boolean } | null;
		page: number;
		filters: Record<string, string[]>;
	};

	type TableRange = {
		// decimal is money or a percentage, in hundredths. date is "yyyy-MM-dd"
		type: "decimal" | "number" | "date";
		symbol?: string;
		unit?: string;
	};

	type TableFilter = { id: string; label: string } & (
		| {
				options: SearchOption[];
				// One choice at a time, shown as tabs with "All". For two or three short options
				tabs?: boolean;
				range?: undefined;
		  }
		| { range: TableRange; options?: undefined; tabs?: undefined }
	);

	type TableRecord = { id: string | number };

	type TableColumn<T extends TableRecord> = {
		id: string;
		header: string;
		value?: (row: T) => unknown;
		cell?: (row: T) => ReactNode;
		align?: "end";
		width?: number;
		sortable?: boolean;
		pinned?: boolean;
		hidden?: boolean;
		edit?:
			| { type: "text" }
			| { type: "decimal"; symbol?: string; unit?: string }
			| { type: "select"; options: { value: string; label: string }[] };
		check?: (row: T) => string | undefined;
	};

	type TableChange<T extends TableRecord> = { id: T["id"]; values: Partial<T> };

	type TableBulkAction<T extends TableRecord> = {
		label: string;
		icon?: ReactNode;
		danger?: boolean;
		onSelect: (ids: T["id"][], clear: () => void) => void;
	};

	type DataTableProps<T extends TableRecord> = {
		"aria-label": string;
		id?: string;
		columns: TableColumn<T>[];
		rows: T[];
		query?: TableQuery;
		onQueryChange?: (query: TableQuery) => void;
		pending?: boolean;
		total?: number;
		pageSize?: number;
		search?: string;
		filters?: TableFilter[];
		rowMenu?: (row: T) => MenuItem[];
		bulkActions?: TableBulkAction<T>[];
		// Each one given adds its button for the ticked rows, and asks first
		onArchive?: (ids: T["id"][]) => Promise<void>;
		onDelete?: (ids: T["id"][]) => Promise<void>;
		expand?: (row: T) => ReactNode;
		onSave?: (changes: TableChange<T>[]) => Promise<void>;
		// Also edit single cells by clicking them. Changes then wait for the Save button
		editCells?: boolean;
		empty?: ReactNode;
		maxHeight?: string;
		className?: string;
	};

	type TableRowProps<T extends TableRecord> = Pick<DataTableProps<T>, "rowMenu" | "expand"> & {
		row: T;
		draft?: Partial<T>;
		columns: TableColumn<T>[];
		titleId: string;
		sticky: number;
		filler: boolean;
		selectable: boolean;
		selected: boolean;
		open: boolean;
		locked: boolean;
		onSelect: (row: T, on: boolean) => void;
		onOpen: (id: T["id"]) => void;
		onEdit?: (row: T, columnId: string, value: unknown) => void;
	};

	type EditCellProps<T extends TableRecord> = {
		column: TableColumn<T>;
		row: T;
		error?: string;
		disabled: boolean;
		onChange: (value: unknown) => void;
	};

	type BulkEditProps<T extends TableRecord> = {
		columns: TableColumn<T>[];
		count: number;
		disabled: boolean;
		// Returns what went wrong, if anything
		onApply: (columnId: string, value: unknown) => Promise<string | undefined>;
	};

	type TableHeadCellProps<T extends TableRecord> = {
		column: TableColumn<T>;
		index: number;
		sticky: number;
		sort: TableQuery["sort"];
		onSort: (sort: TableQuery["sort"]) => void;
		pinned: boolean;
		onPin: () => void;
		onHide?: () => void;
		onResize: (width: number | undefined, done: boolean) => void;
	};

	type ColumnChooserProps = {
		columns: { id: string; header: string }[];
		pins: string[];
		hidden: string[];
		onPin: (id: string) => void;
		onHide: (id: string) => void;
		onReset: () => void;
	};

	type FilterBarProps = {
		filters: TableFilter[];
		value: TableQuery["filters"];
		onChange: (value: TableQuery["filters"]) => void;
	};

	type RangeFilterProps = {
		label: string;
		range: TableRange;
		// "from..to". Either end may be empty
		value: string;
		onChange: (value: string) => void;
	};

	type ActionBarProps = {
		text: string;
		// Shown as a badge before the text
		count?: number;
		tone?: "default" | "bad";
		onClear?: () => void;
		children: ReactNode;
	};

	type PaginationProps = {
		page: number;
		pageSize: number;
		total: number;
		onChange: (page: number) => void;
		className?: string;
	};

	type SearchBoxProps = {
		value: string;
		onChange: (text: string) => void;
		placeholder?: string;
		shortcut?: "k" | "/";
		delay?: number;
		className?: string;
	};

	type MenuItem = {
		label: string;
		icon?: ReactNode;
		// Only shows the keys. The page has to listen for them
		hint?: string;
		danger?: boolean;
		disabled?: boolean;
		onSelect: () => void;
	};

	type MenuProps = {
		trigger: ReactElement;
		items: MenuItem[];
		align?: "start" | "end";
		side?: "top" | "right" | "bottom" | "left";
	};
}

export {};
