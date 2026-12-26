"use client";

import {
	LabelList,
	PolarAngleAxis,
	PolarGrid,
	RadialBar,
	RadialBarChart as RechartsRadialChart,
} from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { animate, CentreText, chartConfig, HoverBox } from "./helpers/shared";

const RadialChart = ({
	slices,
	max,
	tint,
	stacked,
	rounded,
	grid,
	labels,
	centre,
	mini,
	className,
}: RadialChartProps) => {
	const total = slices.reduce((sum, { value }) => sum + value, 0);
	const limit = max ?? (stacked ? total : undefined);
	const single = stacked || slices.length === 1;
	const track = grid ? undefined : { fill: "var(--sunk)" };

	const data: Record<string, string | number>[] =
		stacked ?
			[Object.fromEntries(slices.map(({ key, value }) => [key, value]))]
		:	slices.map((slice) => ({ ...slice, fill: `var(--color-${slice.key})` }));

	return (
		<div className="relative">
			{centre && <CentreText {...centre} />}
			<ChartContainer
				// Names sit on the bars, so they need full-strength colours, not light shades
				config={chartConfig(slices, labels ? undefined : tint)}
				aria-hidden={mini}
				className={cn(
					"relative mx-auto aspect-square max-h-62.5 w-full",
					mini && "size-16",
					className,
				)}
			>
				<RechartsRadialChart
					accessibilityLayer={!mini}
					data={data}
					startAngle={stacked ? 180 : 90}
					endAngle={stacked ? 0 : -270}
					innerRadius={
						!single ? "25%"
						: rounded ?
							"75%"
						:	"65%"
					}
					outerRadius={mini ? "100%" : "90%"}
					margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
				>
					{!mini && <HoverBox hideLabel nameKey={stacked ? undefined : "key"} />}
					{grid && <PolarGrid gridType="circle" stroke="var(--line-strong)" />}
					{limit !== undefined && (
						<PolarAngleAxis
							type="number"
							domain={[0, limit]}
							tick={false}
							axisLine={false}
						/>
					)}
					{stacked ?
						slices.map(({ key }) => (
							<RadialBar
								{...animate(mini)}
								key={key}
								dataKey={key}
								stackId="all"
								fill={`var(--color-${key})`}
								stroke="var(--board)"
								strokeWidth={2}
								cornerRadius={5}
							/>
						))
					:	<RadialBar
							{...animate(mini)}
							dataKey="value"
							background={track}
							cornerRadius={rounded ? 99 : 0}
						>
							{labels && (
								<LabelList
									dataKey="label"
									position="insideStart"
									className="fill-board"
									fontSize={11}
								/>
							)}
						</RadialBar>
					}
				</RechartsRadialChart>
			</ChartContainer>
		</div>
	);
};

export default RadialChart;
