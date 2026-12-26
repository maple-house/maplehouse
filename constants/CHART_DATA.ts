import { dateToDay } from "@/lib/helpers/date";

// Made-up numbers for the chart examples
export const months = [
	{ month: "Jan", partner: 186, direct: 80, showroom: 45 },
	{ month: "Feb", partner: 305, direct: 200, showroom: 100 },
	{ month: "Mar", partner: 237, direct: 120, showroom: 150 },
	{ month: "Apr", partner: 73, direct: 190, showroom: 50 },
	{ month: "May", partner: 209, direct: 130, showroom: 100 },
	{ month: "Jun", partner: 214, direct: 140, showroom: 160 },
];

export const changes = [
	{ month: "Jan", change: 18 },
	{ month: "Feb", change: 20 },
	{ month: "Mar", change: -20 },
	{ month: "Apr", change: 17 },
	{ month: "May", change: -18 },
	{ month: "Jun", change: 14 },
];

export const days = Array.from({ length: 90 }, (_, i) => ({
	day: dateToDay(new Date(2026, 3, 1 + i)),
	partner: Math.round(220 + 90 * Math.sin(i / 4) + 60 * Math.sin(i * 1.7)),
	direct: Math.round(160 + 60 * Math.cos(i / 5) + 40 * Math.sin(i * 2.3)),
}));

export const products = [
	{ key: "laminates", label: "Laminates", value: 275 },
	{ key: "louvers", label: "Louvers", value: 200 },
	{ key: "ply", label: "Ply", value: 187 },
	{ key: "hardware", label: "Hardware", value: 173 },
	{ key: "other", label: "Other", value: 90 },
];

export const productRows = products.map(({ label, value }) => ({ product: label, orders: value }));

export const orders = { key: "orders", label: "Orders" };
export const partner = { key: "partner", label: "Partner" };
export const direct = { key: "direct", label: "Direct" };
export const showroom = { key: "showroom", label: "Showroom" };

export const one = { data: months, xKey: "month", series: [partner] };
export const two = { data: months, xKey: "month", series: [partner, direct] };
export const byProduct = { data: productRows, xKey: "product", series: [orders] };
