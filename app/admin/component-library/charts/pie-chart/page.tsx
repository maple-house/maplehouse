import type { Metadata } from "next";
import PickPieChart from "@/components/charts/PickPieChart";
import PieChart from "@/components/charts/PieChart";
import ChartExamples from "../ChartExamples";
import { products } from "@/constants/CHART_DATA";

export const metadata: Metadata = { title: "Pie chart · Component library" };

const lastYear = products.map((slice, i) => ({ ...slice, value: 120 + i * 35 }));

const examples = [
	{ title: "Simple", chart: <PieChart slices={products} tint="butter" /> },
	{ title: "No separator", chart: <PieChart slices={products} tint="butter" gaps={false} /> },
	{ title: "Label", chart: <PieChart slices={products} tint="butter" labels="lines" /> },
	{ title: "Custom label", chart: <PieChart slices={products} tint="butter" labels="value" /> },
	{ title: "Label list", chart: <PieChart slices={products} tint="butter" labels="name" /> },
	{ title: "Legend", chart: <PieChart slices={products} legend /> },
	{ title: "Donut", chart: <PieChart slices={products} donut /> },
	{ title: "Donut active", chart: <PieChart slices={products} donut activeKey="laminates" /> },
	{
		title: "Donut with text",
		chart: <PieChart slices={products} donut centre={{ value: "925", label: "Orders" }} />,
	},
	{ title: "Stacked", chart: <PieChart slices={products} outer={lastYear} tint="butter" /> },
];

const PieChartLibraryPage = () => {
	return (
		<ChartExamples title="Pie chart" note="Parts of a whole, up to five." examples={examples}>
			<PickPieChart
				title="Interactive"
				description="Orders by product"
				slices={products}
				valueLabel="Orders"
			/>
		</ChartExamples>
	);
};

export default PieChartLibraryPage;
