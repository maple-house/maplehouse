"use client";

import { useState } from "react";
import { Select } from "@/components/inputs/CustomSelect";
import AreaChart from "./AreaChart";
import ChartCard from "./ChartCard";

const ranges = [
	{ value: "90", label: "Last 3 months" },
	{ value: "30", label: "Last 30 days" },
	{ value: "7", label: "Last 7 days" },
];

const RangeAreaChart = ({ title, description, data, ...chart }: RangeAreaChartProps) => {
	const [days, setDays] = useState("90");

	return (
		<ChartCard
			title={title}
			description={description}
			action={
				<Select
					aria-label="Time range"
					options={ranges}
					value={days}
					onChange={setDays}
					className="w-40"
				/>
			}
		>
			<AreaChart {...chart} data={data.slice(-Number(days))} className="aspect-auto h-62.5" />
		</ChartCard>
	);
};

export default RangeAreaChart;
