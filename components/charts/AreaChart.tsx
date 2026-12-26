"use client";

import { useId } from "react";
import { Area, CartesianGrid, AreaChart as RechartsAreaChart, XAxis, YAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import {
	animate,
	axis,
	chartConfig,
	curves,
	edge,
	formatNumber,
	formatX,
	HoverBox,
	LegendRow,
	spacing,
} from "./helpers/shared";

const AreaChart = ({
	data,
	xKey,
	series,
	tint,
	curve = "smooth",
	expand,
	gradient,
	legend,
	yAxis,
	indicator,
	hideLabel,
	mini,
	className,
}: AreaChartProps) => {
	const id = useId();
	const first = data[0]?.[xKey];

	return (
		<ChartContainer
			config={chartConfig(series, tint)}
			aria-hidden={mini}
			className={cn("w-full", mini && "aspect-auto h-10", className)}
		>
			<RechartsAreaChart
				accessibilityLayer={!mini}
				data={data}
				stackOffset={expand ? "expand" : "none"}
				margin={
					mini ?
						{ top: 2, right: 0, bottom: 0, left: 0 }
					:	{ top: 12, right: edge(first), left: yAxis ? 0 : edge(first) }
				}
			>
				{!mini && <CartesianGrid vertical={false} />}
				<XAxis
					{...axis}
					dataKey={xKey}
					hide={mini}
					{...spacing(first)}
					tickFormatter={formatX}
				/>
				{yAxis && (
					<YAxis
						{...axis}
						width="auto"
						tickCount={3}
						tickFormatter={(value: number) =>
							expand ? `${Math.round(value * 100)}%` : formatNumber(value)
						}
					/>
				)}
				{!mini && <HoverBox xKey={xKey} indicator={indicator} hideLabel={hideLabel} />}
				{gradient && (
					<defs>
						{series.map(({ key }) => (
							<linearGradient
								key={key}
								id={`${id}-${key}`}
								x1="0"
								y1="0"
								x2="0"
								y2="1"
							>
								<stop
									offset="5%"
									stopColor={`var(--color-${key})`}
									stopOpacity={0.8}
								/>
								<stop
									offset="95%"
									stopColor={`var(--color-${key})`}
									stopOpacity={0.1}
								/>
							</linearGradient>
						))}
					</defs>
				)}
				{series.map(({ key }) => (
					<Area
						{...animate(mini)}
						key={key}
						dataKey={key}
						type={curves[curve]}
						stackId="all"
						stroke={`var(--color-${key})`}
						strokeWidth={2}
						fill={gradient ? `url(#${id}-${key})` : `var(--color-${key})`}
						fillOpacity={gradient ? 0.6 : 0.4}
					/>
				))}
				{legend && LegendRow({})}
			</RechartsAreaChart>
		</ChartContainer>
	);
};

export default AreaChart;
