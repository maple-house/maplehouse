"use client";

import { useState } from "react";
import { Copy, Download, Eye, Trash2, Truck } from "lucide-react";
import UserAvatar from "@/components/avatar/UserAvatar";
import ProductThumb from "@/components/product_images/ProductThumb";
import Price from "@/components/price/Price";
import KeyValueList from "@/components/key_value/KeyValueList";
import SidePanel from "@/components/side_panel/SidePanel";
import Status from "@/components/status/Status";
import DataTable from "@/components/table/DataTable";
import { toast } from "sonner";
import { STATUSES } from "@/constants/STATUSES";
import { formatDay } from "@/lib/helpers/date";
import { pickThumb } from "@/lib/helpers/product-images";
import { sampleImages } from "../product_images/samples";
import type { DemoOrder } from "./data";
import { useTableQuery } from "@/hooks/table/useTableQuery";

const options = (values: string[]) => values.map((value) => ({ value, label: value }));

const orderColumns: TableColumn<DemoOrder>[] = [
	{
		id: "number",
		header: "Order",
		width: 130,
		sortable: true,
		pinned: true,
		cell: (row) => <span className="font-bold">{row.number}</span>,
	},
	{
		id: "partner",
		header: "Partner",
		width: 210,
		sortable: true,
		cell: (row) => <UserAvatar name={row.partner} showName />,
	},
	{ id: "customer", header: "Customer", width: 190, sortable: true },
	{ id: "city", header: "City", width: 120, sortable: true },
	{
		id: "status",
		header: "Status",
		width: 170,
		cell: (row) => <Status of="order" value={row.status} />,
	},
	{
		id: "placedOn",
		header: "Placed on",
		width: 140,
		sortable: true,
		cell: (row) => formatDay(row.placedOn),
	},
	{ id: "items", header: "Items", width: 100, align: "end", sortable: true },
	{
		id: "total",
		header: "Total",
		width: 140,
		align: "end",
		sortable: true,
		cell: (row) => <Price paise={row.total} className="font-semibold" />,
	},
	{
		id: "paid",
		header: "Paid",
		width: 140,
		align: "end",
		sortable: true,
		cell: (row) => (row.paid === null ? "–" : <Price paise={row.paid} />),
	},
];

const orderFilters: TableFilter[] = [
	{
		id: "status",
		label: "Status",
		options: Object.entries(STATUSES.order).map(([value, { label }]) => ({ value, label })),
	},
	{ id: "city", label: "City", options: options(["Pune", "Mumbai", "Nashik", "Nagpur"]) },
	{
		id: "payment",
		label: "Payment",
		tabs: true,
		options: [
			{ value: "paid", label: "Paid" },
			{ value: "unpaid", label: "Unpaid" },
		],
	},
	{ id: "placedOn", label: "Placed on", range: { type: "date" } },
	{ id: "total", label: "Total", range: { type: "decimal", symbol: "₹" } },
	{ id: "items", label: "Items", range: { type: "number" } },
];

const orderMenu = (row: DemoOrder, onView: (row: DemoOrder) => void): MenuItem[] => [
	{ label: "View order", icon: <Eye />, onSelect: () => onView(row) },
	{
		label: "Copy number",
		icon: <Copy />,
		onSelect: () => navigator.clipboard.writeText(row.number),
	},
	{
		label: "Cancel order",
		icon: <Trash2 />,
		danger: true,
		onSelect: () => toast(`Cancel ${row.number}`),
	},
];

const orderLines = (row: DemoOrder) => (
	<ul className="grid max-w-lg gap-2">
		{Array.from({ length: Math.min(row.items, 3) }, (_, i) => (
			<li key={i} className="flex justify-between gap-4">
				<span>
					<span className="font-bold">EX-{1040 + i}</span>
					<span className="text-ink-2"> · Example laminate, 1 mm</span>
				</span>
				<Price paise={245_000 + i * 15_000} unit="/ sheet" />
			</li>
		))}
	</ul>
);

export const OrdersTable = ({ rows, total }: { rows: DemoOrder[]; total: number }) => {
	const table = useTableQuery();
	const [viewing, setViewing] = useState<DemoOrder>();
	const [open, setOpen] = useState(false);

	const view = (row: DemoOrder) => {
		setViewing(row);
		setOpen(true);
	};

	return (
		<>
			<DataTable
				{...table}
				id="demo-orders"
				aria-label="Orders"
				columns={orderColumns}
				rows={rows}
				total={total}
				pageSize={10}
				search="Search orders"
				filters={orderFilters}
				rowMenu={(row) => orderMenu(row, view)}
				expand={orderLines}
				bulkActions={[
					{
						label: "Export",
						icon: <Download />,
						onSelect: (ids) => toast(`Export ${ids.length}`),
					},
					{
						label: "Mark dispatched",
						icon: <Truck />,
						onSelect: (ids, clear) => {
							toast(`${ids.length} marked`);
							clear();
						},
					},
				]}
				onArchive={async (ids) => {
					toast(`${ids.length} archived`);
				}}
			/>
			{viewing && (
				<SidePanel
					open={open}
					onOpenChange={setOpen}
					title={viewing.number}
					status={<Status of="order" value={viewing.status} />}
				>
					<KeyValueList
						groups={[
							[
								{ label: "Partner", value: viewing.partner },
								{ label: "Customer", value: viewing.customer },
								{ label: "City", value: viewing.city },
								{ label: "Placed on", value: formatDay(viewing.placedOn) },
							],
							[
								{ label: "Items", value: viewing.items },
								{ label: "Total", value: <Price paise={viewing.total} /> },
							],
						]}
					/>
				</SidePanel>
			)}
		</>
	);
};

type PriceRow = {
	id: number;
	code: string;
	image: ProductImage | null;
	brand: string;
	dlp: number;
	markup: number | null;
	mrp: number;
	stock: string;
	note: string;
};

const START: PriceRow[] = Array.from({ length: 45 }, (_, i) => ({
	id: i + 1,
	code: `EX-${1001 + i}`,
	image: i % 7 === 4 ? null : pickThumb(sampleImages(i, `EX-${1001 + i}`)),
	brand: ["Example Brand", "Sample Brand", "Demo Brand"][i % 3],
	dlp: 120_000 + (i % 11) * 8_500,
	markup: 2_000 + (i % 5) * 250,
	mrp: 210_000 + (i % 11) * 14_000,
	stock: ["in", "demand", "out"][i % 3],
	note: "",
}));

const selling = (row: PriceRow) => Math.round(row.dlp * (1 + (row.markup ?? 0) / 10_000));

const priceColumns: TableColumn<PriceRow>[] = [
	{
		id: "code",
		header: "Product",
		width: 210,
		sortable: true,
		pinned: true,
		cell: (row) => (
			<div className="flex items-center gap-3">
				<ProductThumb
					name={row.code}
					image={row.image}
					loadImages={async () => {
						await new Promise((done) => setTimeout(done, 600));
						return sampleImages(row.id - 1, row.code);
					}}
				/>
				<div className="min-w-0">
					<span className="block truncate font-bold">{row.code}</span>
					<span className="block truncate text-meta text-ink-3">{row.brand}</span>
				</div>
			</div>
		),
	},
	{ id: "brand", header: "Brand", width: 150, sortable: true, hidden: true },
	{
		id: "dlp",
		header: "DLP",
		width: 120,
		align: "end",
		sortable: true,
		cell: (row) => <Price paise={row.dlp} />,
	},
	{
		id: "markup",
		header: "Markup",
		width: 140,
		align: "end",
		sortable: true,
		edit: { type: "decimal", unit: "%" },
		cell: (row) => (row.markup === null ? "–" : `${row.markup / 100}%`),
		check: (row) =>
			row.markup === null ? "Enter a markup"
			: selling(row) > row.mrp ? "Above MRP"
			: undefined,
	},
	{
		id: "price",
		header: "Partner price",
		width: 140,
		align: "end",
		sortable: true,
		value: selling,
		cell: (row) => <Price paise={selling(row)} className="font-semibold" />,
	},
	{
		id: "mrp",
		header: "MRP",
		width: 120,
		align: "end",
		sortable: true,
		cell: (row) => <Price paise={row.mrp} />,
	},
	{
		id: "stock",
		header: "Stock",
		width: 160,
		edit: {
			type: "select",
			options: [
				{ value: "in", label: "In stock" },
				{ value: "demand", label: "On demand" },
				{ value: "out", label: "Out of stock" },
			],
		},
	},
	{ id: "note", header: "Note", width: 200, edit: { type: "text" } },
];

export const PriceTable = () => {
	const [rows, setRows] = useState(START);

	return (
		<DataTable
			id="demo-prices"
			aria-label="Price sheet"
			columns={priceColumns}
			rows={rows}
			search="Search products"
			filters={[
				{
					id: "brand",
					label: "Brand",
					options: options(["Example Brand", "Sample Brand", "Demo Brand"]),
				},
			]}
			onSave={async (changes) => {
				await new Promise((done) => setTimeout(done, 800));
				setRows((old) =>
					old.map((row) => ({ ...row, ...changes.find((c) => c.id === row.id)?.values })),
				);
				toast.success("Prices saved");
			}}
			onArchive={async (ids) => {
				setRows((old) => old.filter((row) => !ids.includes(row.id)));
				toast.success(`${ids.length} archived`);
			}}
			onDelete={async (ids) => {
				setRows((old) => old.filter((row) => !ids.includes(row.id)));
				toast.success(`${ids.length} deleted`);
			}}
		/>
	);
};
