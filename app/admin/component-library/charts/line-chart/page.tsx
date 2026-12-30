import type { Metadata } from "next";
import { GitCommitVertical } from "lucide-react";
import LineChart from "@/components/charts/LineChart";
import SwitchChart from "@/components/charts/SwitchChart";
import ChartExamples from "../ChartExamples";
import { byProduct, days, direct, one, partner, two } from "@/constants/CHART_DATA";

export const metadata: Metadata = { title: "Line chart · Component library" };

const examples = [
	{ title: "Default", chart: <LineChart {...one} tint="lilac" hideLabel /> },
	{ title: "Linear", chart: <LineChart {...one} tint="lilac" curve="linear" hideLabel /> },
	{ title: "Step", chart: <LineChart {...one} tint="lilac" curve="step" hideLabel /> },
	{ title: "Multiple", chart: <LineChart {...two} legend /> },
	{ title: "Dots", chart: <LineChart {...one} tint="lilac" dots hideLabel /> },
	{
		title: "Custom dots",
		chart: <LineChart {...one} tint="lilac" dotIcon={<GitCommitVertical fill="inherit" />} />,
	},
	{ title: "Dots colours", chart: <LineChart {...byProduct} tint="slate" dots="colours" /> },
	{
		title: "Label",
		chart: <LineChart {...one} tint="lilac" dots labels="value" indicator="line" />,
	},
	{
		title: "Custom label",
		chart: <LineChart {...byProduct} tint="lilac" dots labels="name" indicator="line" />,
	},
];

const LineChartLibraryPage = () => {
	return (
		<ChartExamples
			title="Line chart"
			note="Follow a trend, or compare a few."
			wide={
				<SwitchChart
					type="line"
					title="Interactive"
					description="Orders per day in the last 3 months"
					data={days}
					xKey="day"
					series={[partner, direct]}
					tint="lilac"
				/>
			}
			examples={examples}
		/>
	);
};

export default LineChartLibraryPage;
