"use client";

import {
	Pie,
	type PieLabelRenderProps,
	type PieSectorShapeProps,
	PieChart as RechartsPieChart,
	Sector,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { animate, CentreText, chartConfig, formatNumber, HoverBox, LegendRow } from "./helpers/shared";

const withFill = (slices: ChartSlice[]) =>
	slices.map((slice) => ({ ...slice, fill: `var(--color-${slice.key})` }));

const PieChart = ({
	slices,
	outer,
	tint,
	donut,
	gaps = true,
	labels,
	activeKey,
	centre,
	legend,
	mini,
	className,
}: PieChartProps) => {
	const label = (props: PieLabelRenderProps) => {
		const { index = 0 } = props;
		const { label: name, value } = slices[index];

		if (labels === "name") {
			const angle = (-Number(props.midAngle) * Math.PI) / 180;
			const radius = Number(props.outerRadius) * 0.62;
			return (
				<text
					x={Number(props.cx) + radius * Math.cos(angle)}
					y={Number(props.cy) + radius * Math.sin(angle)}
					textAnchor="middle"
					dominantBaseline="middle"
					fontSize={12}
					// Lighter shades need dark text
					fill={tint && index > 0 ? "var(--chart-ink)" : "var(--chart-base)"}
				>
					{name}
				</text>
			);
		}

		return (
			<text
				x={props.x}
				y={props.y}
				textAnchor={props.textAnchor}
				dominantBaseline="middle"
				fill="var(--ink)"
			>
				{formatNumber(value)}
			</text>
		);
	};

	const sector = ({ index, outerRadius = 0, ...props }: PieSectorShapeProps) => (
		<Sector
			{...props}
			outerRadius={slices[index]?.key === activeKey ? outerRadius + 8 : outerRadius}
		/>
	);

	const ring = {
		...animate(mini),
		dataKey: "value",
		nameKey: "key",
		stroke: gaps ? "var(--board)" : "none",
		strokeWidth: gaps ? 2 : 0,
		startAngle: 90,
		endAngle: -270,
	};

	return (
		<div className="relative">
			{centre && <CentreText {...centre} />}
			<ChartContainer
				config={chartConfig(slices, tint)}
				aria-hidden={mini}
				className={cn(
					"light-chart relative mx-auto aspect-square max-h-62.5 w-full",
					mini && "size-16",
					className,
				)}
			>
				<RechartsPieChart
					accessibilityLayer={!mini}
					margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
				>
					{!mini && <HoverBox hideLabel />}
					<Pie
						{...ring}
						data={withFill(slices)}
						innerRadius={
							mini ? "62%"
							: donut ?
								"50%"
							:	0
						}
						outerRadius={
							mini ? "100%"
							: outer ?
								"50%"
							:	"80%"
						}
						label={labels && label}
						labelLine={labels === "lines"}
						shape={activeKey ? sector : undefined}
					/>
					{outer && (
						<Pie {...ring} data={withFill(outer)} innerRadius="60%" outerRadius="80%" />
					)}
					{legend && LegendRow({ nameKey: "key" })}
				</RechartsPieChart>
			</ChartContainer>
		</div>
	);
};

export default PieChart;
