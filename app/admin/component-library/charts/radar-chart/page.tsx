import type { Metadata } from "next";
import RadarChart from "@/components/charts/RadarChart";
import ChartExamples from "../ChartExamples";
import { one, two } from "@/constants/CHART_DATA";

export const metadata: Metadata = { title: "Radar chart · Component library" };

const examples = [
	{ title: "Default", chart: <RadarChart {...one} tint="blush" /> },
	{ title: "Dots", chart: <RadarChart {...one} tint="blush" dots /> },
	{ title: "Multiple", chart: <RadarChart {...two} indicator="line" /> },
	{ title: "Lines only", chart: <RadarChart {...two} spokes={false} linesOnly /> },
	{ title: "Custom label", chart: <RadarChart {...two} values indicator="line" /> },
	{ title: "Legend", chart: <RadarChart {...two} legend indicator="line" /> },
	{ title: "Grid custom", chart: <RadarChart {...one} tint="blush" grid="edge" hideLabel /> },
	{ title: "Grid none", chart: <RadarChart {...one} tint="blush" grid="none" dots hideLabel /> },
	{
		title: "Grid circle",
		chart: <RadarChart {...one} tint="blush" grid="circle" dots hideLabel />,
	},
	{
		title: "Grid circle, no lines",
		chart: <RadarChart {...one} tint="blush" grid="circle" spokes={false} dots hideLabel />,
	},
	{
		title: "Grid circle filled",
		chart: <RadarChart {...one} tint="blush" grid="circle" gridFill />,
	},
	{ title: "Grid filled", chart: <RadarChart {...one} tint="blush" gridFill hideLabel /> },
];

const RadarChartLibraryPage = () => {
	return (
		<ChartExamples
			title="Radar chart"
			note="The shape of several scores at once."
			examples={examples}
		/>
	);
};

export default RadarChartLibraryPage;
