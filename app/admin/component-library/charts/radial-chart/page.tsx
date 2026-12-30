import type { Metadata } from "next";
import RadialChart from "@/components/charts/RadialChart";
import ChartExamples from "../ChartExamples";
import { products } from "@/constants/CHART_DATA";

export const metadata: Metadata = { title: "Radial chart · Component library" };

const target = [{ key: "delivered", label: "Delivered", value: 144 }];
const split = [
	{ key: "partner", label: "Partner", value: 1260 },
	{ key: "direct", label: "Direct", value: 570 },
];

const examples = [
	{ title: "Simple", chart: <RadialChart slices={products} tint="sky" /> },
	{ title: "Label", chart: <RadialChart slices={products} labels /> },
	{ title: "Grid", chart: <RadialChart slices={products} tint="sky" grid /> },
	{
		title: "Text",
		chart: (
			<RadialChart
				slices={target}
				max={200}
				tint="mint"
				rounded
				centre={{ value: "72%", label: "Delivered" }}
			/>
		),
	},
	{
		title: "Shape",
		chart: (
			<RadialChart
				slices={target}
				max={200}
				tint="lilac"
				centre={{ value: "144", label: "of 200 orders" }}
			/>
		),
	},
	{
		title: "Stacked",
		chart: (
			<RadialChart
				slices={split}
				tint="blush"
				stacked
				centre={{ value: "1,830", label: "Orders" }}
			/>
		),
	},
];

const RadialChartLibraryPage = () => {
	return (
		<ChartExamples
			title="Radial chart"
			note="Progress to a target, or a few amounts in rings."
			examples={examples}
		/>
	);
};

export default RadialChartLibraryPage;
