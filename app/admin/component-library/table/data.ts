import type { OrderStatus } from "@/constants/DATABASE";

const pick = <T>(list: readonly T[], n: number) => list[n % list.length];

const PARTNERS = [
	"Example Admin",
	"Sample Partner",
	"Demo Studio",
	"Sample Interiors",
	"Example Architects",
];
const CITIES = ["Pune", "Mumbai", "Nashik", "Nagpur"];
const STATUSES: OrderStatus[] = ["confirmed", "part_dispatched", "dispatched", "delivered"];

export type DemoOrder = {
	id: number;
	number: string;
	partner: string;
	customer: string;
	city: string;
	status: OrderStatus;
	placedOn: string;
	items: number;
	total: number;
	paid: number | null;
};

export const ORDERS: DemoOrder[] = Array.from({ length: 214 }, (_, i) => {
	const total = 1_850_000 + ((i * 7919) % 97) * 124_500;
	return {
		id: i + 1,
		number: `MH-${1254 - i}`,
		partner: pick(PARTNERS, i * 3 + (i >> 2)),
		customer: `Example Customer ${(i % 40) + 1}`,
		city: pick(CITIES, i + (i >> 3)),
		status: pick(STATUSES, i * 5 + (i >> 1)),
		placedOn: `2026-${String(12 - Math.floor(i / 28)).padStart(2, "0")}-${String(28 - (i % 28)).padStart(2, "0")}`,
		items: (i % 9) + 1,
		total,
		paid: i % 6 === 0 ? null : Math.round(total * pick([1, 0.5, 0.25], i)),
	};
});
