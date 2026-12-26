"use client";

import {
	CartesianGrid,
	type DotItemDotProps,
	LabelList,
	Line,
	LineChart as RechartsLineChart,
	XAxis,
	YAxis,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import {
	animate,
	axis,
	chartColour,
	chartConfig,
	curves,
	edge,
	formatNumber,
	formatX,
	HoverBox,
	labelText,
	LegendRow,
	spacing,
} from "./helpers/shared";

const LineChart = ({
	data,
	xKey,
	series,
	tint,
	curve = "smooth",
	dots,
	dotIcon,
	labels,
	legend,
	yAxis,
	indicator,
	hideLabel,
	mini,
	className,
}: LineChartProps) => {
	const customDot = ({ cx, cy, index }: DotItemDotProps, key: string) => {
		if (cx == null || cy == null) return <g key={index} />;
		return dotIcon ?
				<g
					key={index}
					transform={`translate(${cx - 12} ${cy - 12})`}
					style={{ color: `var(--color-${key})`, fill: "var(--board)" }}
				>
					{dotIcon}
				</g>
			:	<circle key={index} cx={cx} cy={cy} r={5} fill={chartColour(index)} />;
	};

	const first = data[0]?.[xKey];

	return (
		<ChartContainer
			config={chartConfig(series, tint)}
			aria-hidden={mini}
			className={cn("w-full", mini && "aspect-auto h-10", className)}
		>
			<RechartsLineChart
				accessibilityLayer={!mini}
				data={data}
				margin={
					mini ?
						{ top: 2, right: 2, bottom: 2, left: 2 }
					:	{
							top: labels ? 24 : 12,
							right: labels === "name" ? 32 : edge(first),
							left:
								yAxis ? 0
								: labels === "name" ? 32
								: edge(first),
						}
				}
			>
				{!mini && <CartesianGrid vertical={false} />}
				<XAxis
					{...axis}
					dataKey={xKey}
					hide={mini || labels === "name"}
					{...spacing(first)}
					tickFormatter={formatX}
				/>
				{(yAxis || mini) && (
					<YAxis
						{...axis}
						hide={mini}
						domain={mini ? ["dataMin", "dataMax"] : undefined}
						width="auto"
						tickCount={3}
						tickFormatter={formatNumber}
					/>
				)}
				{!mini && <HoverBox xKey={xKey} indicator={indicator} hideLabel={hideLabel} />}
				{series.map(({ key }) => (
					<Line
						{...animate(mini)}
						key={key}
						dataKey={key}
						type={curves[curve]}
						stroke={`var(--color-${key})`}
						strokeWidth={2}
						dot={
							dotIcon || dots === "colours" ? (props) => customDot(props, key)
							: dots ?
								{ fill: `var(--color-${key})` }
							:	false
						}
						activeDot={{ r: 6 }}
					>
						{labels && (
							<LabelList
								{...labelText}
								position="top"
								dataKey={labels === "name" ? xKey : key}
							/>
						)}
					</Line>
				))}
				{legend && LegendRow({})}
			</RechartsLineChart>
		</ChartContainer>
	);
};

export default LineChart;
