import { cn } from "@/lib/utils";

export const readCell = <T extends TableRecord>(column: TableColumn<T>, row: T) =>
	column.value ? column.value(row) : row[column.id as keyof T];

export const columnWidth = <T extends TableRecord>(column: TableColumn<T>) => column.width ?? 160;

export const pinnedEdge =
	"tablet:after:pointer-events-none tablet:after:absolute tablet:after:inset-y-0 tablet:after:-right-2.5 tablet:after:w-2.5 tablet:after:border-l tablet:after:border-line-strong tablet:after:bg-linear-to-r tablet:after:from-ink/8 tablet:after:to-transparent tablet:after:opacity-0 tablet:after:transition-opacity tablet:group-data-scrolled/table:after:opacity-100";

export const menuEdge =
	"tablet:before:pointer-events-none tablet:before:absolute tablet:before:inset-y-0 tablet:before:-left-2.5 tablet:before:w-2.5 tablet:before:border-r tablet:before:border-line-strong tablet:before:bg-linear-to-l tablet:before:from-ink/8 tablet:before:to-transparent tablet:before:opacity-0 tablet:before:transition-opacity tablet:group-data-more/table:before:opacity-100";

export const stickyCell = (index: number, sticky: number) =>
	index < sticky ?
		{
			style: { left: `var(--left-${index})` },
			className: cn("tablet:sticky", index === sticky - 1 && pinnedEdge),
		}
	:	{};
