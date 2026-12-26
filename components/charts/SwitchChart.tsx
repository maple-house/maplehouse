"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import BarChart from "./BarChart";
import ChartCard from "./ChartCard";
import LineChart from "./LineChart";
import { formatNumber } from "./helpers/shared";

const SwitchChart = ({ type, title, description, data, xKey, series, tint }: SwitchChartProps) => {
	const [active, setActive] = useState(series[0].key);
	const Chart = type === "bar" ? BarChart : LineChart;

	return (
		<ChartCard
			title={title}
			description={description}
			action={
				<div className="flex gap-2">
					{series.map(({ key, label }) => (
						<button
							key={key}
							type="button"
							aria-pressed={key === active}
							onClick={() => setActive(key)}
							className={cn(
								"grid cursor-pointer rounded-control px-4 py-2 text-left duration-150 ease-out hover:bg-sunk",
								key === active && "bg-sunk",
							)}
						>
							<span className="text-meta text-ink-3">{label}</span>
							<span className="text-h2">
								{formatNumber(data.reduce((sum, row) => sum + Number(row[key]), 0))}
							</span>
						</button>
					))}
				</div>
			}
		>
			<Chart
				data={data}
				xKey={xKey}
				series={series.filter(({ key }) => key === active)}
				tint={tint}
				className="aspect-auto h-62.5"
			/>
		</ChartCard>
	);
};

export default SwitchChart;
