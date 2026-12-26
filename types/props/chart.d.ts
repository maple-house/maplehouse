import type { ReactNode } from "react";
import type { TINTS } from "@/constants/TINTS";

declare global {
	type ChartTint = keyof typeof TINTS;
	type ChartSeries = { key: string; label: string; icon?: ReactNode };
	type ChartSlice = { key: string; label: string; value: number };

	type ChartLook = { tint?: ChartTint; legend?: boolean; className?: string };

	type XYChartProps = ChartLook & {
		data: Record<string, string | number>[];
		xKey: string;
		series: ChartSeries[];
		yAxis?: boolean;
		indicator?: "dot" | "line" | "dashed";
		hideLabel?: boolean;
		mini?: boolean;
	};

	type ChartCurve = "smooth" | "linear" | "step";

	type AreaChartProps = XYChartProps & {
		curve?: ChartCurve;
		expand?: boolean;
		gradient?: boolean;
	};

	type LineChartProps = XYChartProps & {
		curve?: ChartCurve;
		dots?: boolean | "colours";
		dotIcon?: ReactNode;
		labels?: "value" | "name";
	};

	type BarChartProps = XYChartProps & {
		horizontal?: boolean;
		stacked?: boolean;
		labels?: "value" | "inside";
		colours?: "each" | "negative";
		activeIndex?: number;
	};

	type PieChartProps = ChartLook & {
		slices: ChartSlice[];
		outer?: ChartSlice[];
		donut?: boolean;
		gaps?: boolean;
		labels?: "lines" | "value" | "name";
		activeKey?: string;
		centre?: { value: string; label: string };
		mini?: boolean;
	};

	type RadarChartProps = Omit<XYChartProps, "yAxis" | "mini"> & {
		grid?: "web" | "circle" | "edge" | "none";
		spokes?: boolean;
		gridFill?: boolean;
		dots?: boolean;
		linesOnly?: boolean;
		values?: boolean;
	};

	type RadialChartProps = Omit<ChartLook, "legend"> & {
		slices: ChartSlice[];
		max?: number;
		stacked?: boolean;
		rounded?: boolean;
		grid?: boolean;
		labels?: boolean;
		centre?: { value: string; label: string };
		mini?: boolean;
	};

	type ChartCardProps = {
		title: string;
		description?: ReactNode;
		action?: ReactNode;
		footer?: ReactNode;
		className?: string;
		children: ReactNode;
	};

	type RangeAreaChartProps = Omit<AreaChartProps, "className" | "mini"> &
		Pick<ChartCardProps, "title" | "description">;

	type SwitchChartProps = Pick<XYChartProps, "data" | "xKey" | "series" | "tint"> &
		Pick<ChartCardProps, "title" | "description"> & { type: "bar" | "line" };

	type PickPieChartProps = Pick<PieChartProps, "slices" | "tint"> &
		Pick<ChartCardProps, "title" | "description"> & { valueLabel: string };
}

export {};
