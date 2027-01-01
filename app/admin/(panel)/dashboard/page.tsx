import type { Metadata } from "next";
import { ClipboardList, IndianRupee, ShoppingCart, Users } from "lucide-react";
import AreaChart from "@/components/charts/AreaChart";
import BarChart from "@/components/charts/BarChart";
import ChartCard from "@/components/charts/ChartCard";
import PickPieChart from "@/components/charts/PickPieChart";
import RangeAreaChart from "@/components/charts/RangeAreaChart";
import Price from "@/components/price/Price";
import StatCard from "@/components/stat-card/StatCard";
import Status from "@/components/status/Status";
import { days, direct, one, partner, products } from "@/constants/CHART_DATA";

export const metadata: Metadata = { title: "Dashboard · Maple House" };

const latestOrders = [
	{ number: "MH-1042", partner: "Studio Kaya", paise: 18450000, status: "confirmed" },
	{ number: "MH-1041", partner: "Rao Interiors", paise: 7280000, status: "part_dispatched" },
	{ number: "MH-1040", partner: "Atelier North", paise: 24615000, status: "dispatched" },
	{ number: "MH-1039", partner: "Meera Shah Design", paise: 5390000, status: "delivered" },
	{ number: "MH-1038", partner: "Form & Grain", paise: 11825000, status: "delivered" },
] as const;

// shortcut: every number here is made up. With real data, call requireRole("admin") in this page first
const DashboardPage = () => (
	<div className="grid gap-4">
		<header className="mb-2">
			<h1 className="text-h2">Dashboard</h1>
			<p className="mt-1 text-body text-ink-2">Demo numbers, not real sales.</p>
		</header>

		<div className="grid gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
			<StatCard
				icon={<IndianRupee />}
				tint="sky"
				label="Sales this month"
				value={<Price paise={124850000} />}
				change={{ direction: "up", text: "12% vs last month" }}
				chart={<AreaChart {...one} tint="sky" gradient mini />}
			/>
			<StatCard
				icon={<ShoppingCart />}
				tint="mint"
				label="Orders this month"
				value="214"
				change={{ direction: "up", text: "5 vs last month" }}
				chart={<BarChart {...one} tint="mint" mini />}
			/>
			<StatCard
				icon={<ClipboardList />}
				tint="butter"
				label="Stock checks waiting"
				value="6"
				change={{ direction: "flat", text: "Same as yesterday" }}
				live
			/>
			<StatCard
				icon={<Users />}
				tint="lilac"
				label="Active Partners"
				value="24"
				change={{ direction: "up", text: "2 new this month" }}
			/>
		</div>

		<RangeAreaChart
			title="Orders by day"
			description="Partner and direct sales"
			data={days}
			xKey="day"
			series={[partner, direct]}
			gradient
			legend
		/>

		<div className="grid gap-4 desktop:grid-cols-2">
			<PickPieChart
				title="Orders by product"
				description="Last 6 months"
				slices={products}
				valueLabel="Orders"
			/>
			<ChartCard title="Latest orders">
				<ul className="divide-y divide-line">
					{latestOrders.map(({ number, partner, paise, status }) => (
						<li key={number} className="flex items-center justify-between gap-4 py-3">
							<div className="min-w-0">
								<p className="text-body font-semibold">{number}</p>
								<p className="truncate text-meta text-ink-2">{partner}</p>
							</div>
							<div className="grid shrink-0 justify-items-end gap-1">
								<Price paise={paise} className="text-body font-semibold" />
								<Status of="order" value={status} />
							</div>
						</li>
					))}
				</ul>
			</ChartCard>
		</div>
	</div>
);

export default DashboardPage;
