import type { Metadata } from "next";
import BarChart from "@/components/charts/BarChart";
import SwitchChart from "@/components/charts/SwitchChart";
import ChartExamples from "../ChartExamples";
import { byProduct, changes, days, direct, one, partner, two } from "@/constants/CHART_DATA";

export const metadata: Metadata = { title: "Bar chart · Component library" };

const examples = [
	{ title: "Default", chart: <BarChart {...one} tint="mint" hideLabel /> },
	{ title: "Horizontal", chart: <BarChart {...one} tint="mint" horizontal hideLabel /> },
	{ title: "Multiple", chart: <BarChart {...two} tint="mint" indicator="dashed" /> },
	{ title: "Stacked with legend", chart: <BarChart {...two} tint="mint" stacked legend /> },
	{ title: "Label", chart: <BarChart {...one} tint="mint" labels="value" hideLabel /> },
	{
		title: "Custom label",
		chart: <BarChart {...one} tint="mint" horizontal labels="inside" indicator="line" />,
	},
	{ title: "Mixed", chart: <BarChart {...byProduct} horizontal colours="each" /> },
	{ title: "Active", chart: <BarChart {...byProduct} colours="each" activeIndex={2} /> },
	{
		title: "Negative",
		chart: (
			<BarChart
				data={changes}
				xKey="month"
				series={[{ key: "change", label: "Change" }]}
				tint="mint"
				colours="negative"
			/>
		),
	},
];

const BarChartLibraryPage = () => {
	return (
		<ChartExamples
			title="Bar chart"
			note="Compare amounts side by side."
			wide={
				<SwitchChart
					type="bar"
					title="Interactive"
					description="Orders per day in the last 3 months"
					data={days}
					xKey="day"
					series={[partner, direct]}
					tint="mint"
				/>
			}
			examples={examples}
		/>
	);
};

export default BarChartLibraryPage;
