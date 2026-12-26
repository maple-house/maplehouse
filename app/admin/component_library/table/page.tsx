import { Suspense } from "react";
import type { Metadata } from "next";
import { TableSkeleton } from "@/components/skeleton/Skeletons";
import { applyTableQuery, readTableQuery } from "@/lib/helpers/table-query";
import { cn } from "@/lib/utils";
import { type DemoOrder, ORDERS } from "./data";
import { OrdersTable, PriceTable } from "./examples";

export const metadata: Metadata = { title: "Table · Component library" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const Orders = async ({ searchParams }: Props) => {
	const { rows, total } = applyTableQuery(
		ORDERS,
		readTableQuery(await searchParams),
		10,
		["number", "partner", "customer"],
		(row, id) =>
			id === "payment" ?
				row.paid === null ? "unpaid" : "paid"
			:	row[id as keyof DemoOrder],
	);

	return <OrdersTable rows={rows} total={total} />;
};

const Sheet = ({
	theme,
	title,
	children,
}: {
	theme: "light" | "dark";
	title: string;
	children: React.ReactNode;
}) => {
	return (
		<section
			className={cn(
				theme,
				"grid min-w-0 gap-4 rounded-panel bg-board p-4 text-ink tablet:p-6",
			)}
		>
			<h2 className="text-h3">{title}</h2>
			{children}
		</section>
	);
};

const TableLibraryPage = ({ searchParams }: Props) => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-4 tablet:p-8">
			<header>
				<h1 className="text-h2">Table</h1>
				<p className="mt-1 text-body text-ink-2">
					Open a column’s arrow to pin it to the start. Drag its edge to resize it.
				</p>
			</header>
			<Sheet theme="light" title="Orders, from the server">
				<Suspense fallback={<TableSkeleton rows={10} />}>
					<Orders searchParams={searchParams} />
				</Suspense>
			</Sheet>
			<Sheet theme="dark" title="Price sheet, bulk actions">
				<PriceTable />
			</Sheet>
		</main>
	);
};

export default TableLibraryPage;
