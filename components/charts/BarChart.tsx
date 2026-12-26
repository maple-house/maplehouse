"use client";

import {
	Bar,
	type BarShapeProps,
	CartesianGrid,
	LabelList,
	BarChart as RechartsBarChart,
	Rectangle,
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
	edge,
	formatNumber,
	formatX,
	HoverBox,
	labelText,
	LegendRow,
	spacing,
} from "./helpers/shared";

const BarChart = ({
	data,
	xKey,
	series,
	tint,
	horizontal,
	stacked,
	labels,
	colours,
	activeIndex,
	legend,
	yAxis,
	indicator,
	hideLabel,
	mini,
	className,
}: BarChartProps) => {
	// A "fill" on the row colours that one bar
	const rows =
		colours ?
			data.map((row, i) => ({
				...row,
				fill:
					colours === "each" ? chartColour(i, tint)
					: Number(row[series[0].key]) < 0 ? "var(--icon-slate)"
					: chartColour(0, tint),
			}))
		:	data;

	const names = { ...axis, dataKey: xKey, tickFormatter: formatX };
	const hideNames = mini || labels === "inside" || colours === "negative";

	// Only the outer end of a stack is rounded
	const radius = (i: number): number | [number, number, number, number] => {
		if (!stacked) return mini ? 2 : 6;
		if (i < series.length - 1) return 0;
		return horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0];
	};

	const activeBar = ({ index, ...props }: BarShapeProps) =>
		index === activeIndex ?
			<Rectangle
				{...props}
				fillOpacity={0.8}
				stroke={String(props.payload.fill ?? props.fill)}
				strokeWidth={2}
				strokeDasharray={4}
				strokeDashoffset={4}
			/>
		:	<Rectangle {...props} />;

	const first = data[0]?.[xKey];

	return (
		<ChartContainer
			config={chartConfig(series, tint)}
			aria-hidden={mini}
			className={cn("w-full", mini && "aspect-auto h-10", className)}
		>
			<RechartsBarChart
				accessibilityLayer={!mini}
				data={rows}
				layout={horizontal ? "vertical" : "horizontal"}
				margin={
					mini ?
						{ top: 0, right: 0, bottom: 0, left: 0 }
					:	{
							top: labels || colours ? 20 : 12,
							right: labels && horizontal ? 36 : edge(first),
							bottom: colours === "negative" ? 20 : 0,
							left: horizontal || yAxis ? 0 : edge(first),
						}
				}
			>
				{!mini && <CartesianGrid vertical={!!horizontal} horizontal={!horizontal} />}
				{horizontal ?
					<>
						<XAxis type="number" hide />
						<YAxis {...names} type="category" width="auto" hide={hideNames} />
					</>
				:	<>
						<XAxis {...names} {...spacing(first)} hide={hideNames} />
						{yAxis && (
							<YAxis
								{...axis}
								width="auto"
								tickCount={3}
								tickFormatter={formatNumber}
							/>
						)}
					</>
				}
				{!mini && <HoverBox xKey={xKey} indicator={indicator} hideLabel={hideLabel} />}
				{series.map(({ key }, i) => (
					<Bar
						{...animate(mini)}
						key={key}
						dataKey={key}
						stackId={stacked ? "all" : undefined}
						fill={colours ? undefined : `var(--color-${key})`}
						radius={radius(i)}
						stroke={stacked ? "var(--board)" : undefined}
						strokeWidth={stacked ? 1 : undefined}
						shape={activeIndex === undefined ? undefined : activeBar}
					>
						{labels === "inside" && (
							<LabelList
								{...labelText}
								dataKey={xKey}
								position="insideLeft"
								className="fill-board"
							/>
						)}
						{labels && (
							<LabelList {...labelText} position={horizontal ? "right" : "top"} />
						)}
						{colours === "negative" && (
							<LabelList {...labelText} dataKey={xKey} position="top" />
						)}
					</Bar>
				))}
				{legend && LegendRow({})}
			</RechartsBarChart>
		</ChartContainer>
	);
};

export default BarChart;
