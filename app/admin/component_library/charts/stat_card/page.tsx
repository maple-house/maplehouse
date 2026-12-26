import type { Metadata } from "next";
import {
	ClipboardList,
	IndianRupee,
	Layers,
	PackageCheck,
	Radar,
	ShoppingCart,
	Target,
	Users,
} from "lucide-react";
import AreaChart from "@/components/charts/AreaChart";
import BarChart from "@/components/charts/BarChart";
import LineChart from "@/components/charts/LineChart";
import PieChart from "@/components/charts/PieChart";
import RadarChart from "@/components/charts/RadarChart";
import RadialChart from "@/components/charts/RadialChart";
import Price from "@/components/price/Price";
import StatCard from "@/components/stat_card/StatCard";
import { cn } from "@/lib/utils";
import { one, products, two } from "@/constants/CHART_DATA";

export const metadata: Metadata = { title: "Stat card · Component library" };

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<div className="grid gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
				<StatCard
					icon={<IndianRupee />}
					tint="sky"
					label="Sales · area"
					value={<Price paise={124850000} />}
					change={{ direction: "up", text: "12% vs last month" }}
					chart={<AreaChart {...one} tint="sky" gradient mini />}
				/>
				<StatCard
					icon={<ShoppingCart />}
					tint="mint"
					label="Orders · bar"
					value="214"
					change={{ direction: "up", text: "5 vs last month" }}
					chart={<BarChart {...one} tint="mint" mini />}
				/>
				<StatCard
					icon={<PackageCheck />}
					tint="lilac"
					label="Delivered · line"
					value="140"
					change={{ direction: "down", text: "4 vs last month" }}
					chart={<LineChart {...one} tint="lilac" mini />}
				/>
				<StatCard
					icon={<Users />}
					tint="slate"
					label="Partner and direct · stacked bar"
					value="354"
					change={{ direction: "flat", text: "Same as last month" }}
					chart={<BarChart {...two} tint="slate" stacked mini />}
				/>
				<StatCard
					icon={<Layers />}
					tint="butter"
					label="Laminates share · pie"
					value="30%"
					change={{ direction: "up", text: "2% vs last month" }}
					chart={<PieChart slices={products} tint="butter" mini />}
					chartSide="right"
				/>
				<StatCard
					icon={<Target />}
					tint="blush"
					label="Delivery target · radial"
					value="72%"
					change={{ direction: "down", text: "3% vs last month" }}
					chart={
						<RadialChart
							slices={[{ key: "delivered", label: "Delivered", value: 72 }]}
							max={100}
							tint="blush"
							rounded
							mini
						/>
					}
					chartSide="right"
				/>
				<StatCard
					icon={<ClipboardList />}
					tint="butter"
					label="Stock checks waiting"
					value="6"
					change={{ direction: "flat", text: "Same as yesterday" }}
					live
				/>
				<StatCard icon={<Users />} tint="sky" label="Active Partners" value="24" />
				<StatCard
					icon={<Radar />}
					tint="lilac"
					label="Orders by month · radar"
					value="1,224"
					change={{ direction: "up", text: "8% vs last year" }}
					chart={<RadarChart {...one} tint="lilac" />}
					className="tablet:col-span-2"
				/>
			</div>
		</section>
	);
};

const StatCardLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Stat card</h1>
				<p className="mt-1 text-body text-ink-2">
					One number, how it changed, and an optional small chart. All numbers here are
					made up.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default StatCardLibraryPage;
