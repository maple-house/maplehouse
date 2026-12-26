import {
	type ChartConfig,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { dayToDate, isDay } from "@/lib/helpers/date";

const ORDER: ChartTint[] = ["sky", "mint", "lilac", "butter", "blush", "slate"];
const OPACITY = [100, 75, 55, 40, 28];

export const chartColour = (i: number, tint?: ChartTint) =>
	tint ?
		`color-mix(in oklab, var(--icon-${tint}) ${OPACITY[i % OPACITY.length]}%, var(--chart-base, var(--board)))`
	:	`var(--icon-${ORDER[i % ORDER.length]})`;

export const chartConfig = (items: ChartSeries[], tint?: ChartTint): ChartConfig =>
	Object.fromEntries(
		items.map(({ key, label, icon }, i) => [
			key,
			{
				label,
				color: chartColour(i, tint),
				icon:
					icon ?
						() => (
							<span
								aria-hidden="true"
								className="[&_svg]:size-3"
								style={{ color: `var(--color-${key})` }}
							>
								{icon}
							</span>
						)
					:	undefined,
			},
		]),
	);

export const curves = { smooth: "monotone", linear: "linear", step: "step" } as const;

export const axis = {
	tick: { fill: "var(--ink-3)" },
	tickLine: false,
	axisLine: false,
	tickMargin: 8,
};

export const animate = (mini?: boolean) => ({
	isAnimationActive: mini ? false : ("auto" as const),
});

export const labelText = { className: "fill-ink", fontSize: 12, offset: 10 };

export const formatX = (value: unknown) => {
	const text = String(value);
	return isDay(text) ?
			dayToDate(text).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
		:	text;
};

export const spacing = (first: unknown) =>
	isDay(String(first)) ?
		({ interval: "equidistantPreserveStart", minTickGap: 24 } as const)
	:	({ interval: "preserveStartEnd", minTickGap: 4 } as const);

export const edge = (first: unknown) => (isDay(String(first)) ? 20 : 12);

export const formatNumber = (value: number) => value.toLocaleString("en-IN");

export const HoverBox = ({
	xKey,
	...props
}: Pick<XYChartProps, "indicator" | "hideLabel"> & { xKey?: string; nameKey?: string }) => (
	<ChartTooltip
		cursor={false}
		content={
			<ChartTooltipContent
				{...props}
				labelFormatter={
					xKey ? (_, payload) => formatX(payload[0]?.payload[xKey]) : undefined
				}
			/>
		}
	/>
);

export const LegendRow = ({ nameKey }: { nameKey?: string }) => (
	<ChartLegend
		itemSorter={null}
		content={<ChartLegendContent nameKey={nameKey} className="flex-wrap gap-x-4 gap-y-1" />}
	/>
);

export const CentreText = ({ value, label }: { value: string; label: string }) => (
	<div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
		<p className="text-figure text-ink">{value}</p>
		<p className="text-meta text-ink-3">{label}</p>
	</div>
);
