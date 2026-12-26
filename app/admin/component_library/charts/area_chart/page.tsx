import type { Metadata } from "next";
import { Store, Truck } from "lucide-react";
import AreaChart from "@/components/charts/AreaChart";
import RangeAreaChart from "@/components/charts/RangeAreaChart";
import ChartExamples from "../ChartExamples";
import { days, direct, one, partner, showroom, two } from "@/constants/CHART_DATA";

export const metadata: Metadata = { title: "Area chart · Component library" };

const examples = [
	{ title: "Default", chart: <AreaChart {...one} tint="sky" indicator="line" /> },
	{ title: "Linear", chart: <AreaChart {...one} tint="sky" curve="linear" hideLabel /> },
	{ title: "Step", chart: <AreaChart {...one} tint="sky" curve="step" hideLabel /> },
	{ title: "Legend", chart: <AreaChart {...two} tint="sky" indicator="line" legend /> },
	{ title: "Stacked", chart: <AreaChart {...two} tint="sky" /> },
	{
		title: "Stacked expanded",
		chart: (
			<AreaChart
				{...two}
				series={[partner, direct, showroom]}
				tint="sky"
				indicator="line"
				expand
			/>
		),
	},
	{
		title: "Icons",
		chart: (
			<AreaChart
				{...two}
				series={[
					{ ...partner, icon: <Store /> },
					{ ...direct, icon: <Truck /> },
				]}
				indicator="line"
				legend
			/>
		),
	},
	{ title: "Gradient", chart: <AreaChart {...two} tint="sky" gradient /> },
	{ title: "Axes", chart: <AreaChart {...two} tint="sky" yAxis /> },
];

const AreaChartLibraryPage = () => {
	return (
		<ChartExamples
			title="Area chart"
			note="Change over time, and how parts add up."
			wide={
				<RangeAreaChart
					title="Interactive"
					description="Orders per day"
					data={days}
					xKey="day"
					series={[partner, direct]}
					gradient
					legend
				/>
			}
			examples={examples}
		/>
	);
};

export default AreaChartLibraryPage;
