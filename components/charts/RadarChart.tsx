"use client";

import {
	PolarAngleAxis,
	PolarGrid,
	Radar,
	RadarChart as RechartsRadarChart,
	type BaseTickContentProps,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { axis, chartConfig, formatNumber, HoverBox, LegendRow } from "./helpers/shared";

const RadarChart = ({
	data,
	xKey,
	series,
	tint,
	grid = "web",
	spokes = true,
	gridFill,
	dots,
	linesOnly,
	values,
	legend,
	indicator,
	hideLabel,
	className,
}: RadarChartProps) => {
	const radius = legend ? 70 : 85;

	const valueTick = ({ x, y, textAnchor, index }: BaseTickContentProps) => (
		<text x={x} y={Number(y) - (index === 0 ? 10 : 0)} textAnchor={textAnchor} fontSize={12}>
			<tspan className="fill-ink font-semibold">
				{series.map(({ key }) => formatNumber(Number(data[index][key]))).join(" / ")}
			</tspan>
			<tspan x={x} dy="1.2em" className="fill-ink-3">
				{data[index][xKey]}
			</tspan>
		</text>
	);

	return (
		<ChartContainer
			config={chartConfig(series, tint)}
			className={cn("mx-auto aspect-square max-h-62.5 w-full", className)}
		>
			<RechartsRadarChart data={data} outerRadius={radius}>
				<HoverBox xKey={xKey} indicator={indicator} hideLabel={hideLabel} />
				{grid !== "none" && (
					<PolarGrid
						gridType={grid === "circle" ? "circle" : "polygon"}
						radialLines={spokes && grid !== "edge"}
						polarRadius={grid === "edge" ? [radius] : undefined}
						stroke="var(--line-strong)"
						className={gridFill ? "opacity-20" : undefined}
						fill={gridFill ? `var(--color-${series[0].key})` : "none"}
					/>
				)}
				<PolarAngleAxis dataKey={xKey} tick={values ? valueTick : axis.tick} />
				{series.map(({ key }) => (
					<Radar
						key={key}
						dataKey={key}
						fill={`var(--color-${key})`}
						fillOpacity={linesOnly ? 0 : 0.5}
						stroke={`var(--color-${key})`}
						strokeWidth={linesOnly ? 2 : 1}
						dot={dots && { r: 4, fillOpacity: 1 }}
					/>
				))}
				{legend && LegendRow({})}
			</RechartsRadarChart>
		</ChartContainer>
	);
};

export default RadarChart;
