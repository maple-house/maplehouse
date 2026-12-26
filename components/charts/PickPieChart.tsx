"use client";

import { useState } from "react";
import { Select } from "@/components/inputs/CustomSelect";
import ChartCard from "./ChartCard";
import PieChart from "./PieChart";
import { formatNumber } from "./helpers/shared";

const PickPieChart = ({ title, description, slices, tint, valueLabel }: PickPieChartProps) => {
	const [active, setActive] = useState(slices[0].key);
	const value = slices.find(({ key }) => key === active)?.value ?? 0;

	return (
		<ChartCard
			title={title}
			description={description}
			action={
				<Select
					aria-label="Highlight"
					options={slices.map(({ key, label }) => ({ value: key, label }))}
					value={active}
					onChange={setActive}
					className="w-36"
				/>
			}
		>
			<PieChart
				slices={slices}
				tint={tint}
				donut
				activeKey={active}
				centre={{ value: formatNumber(value), label: valueLabel }}
			/>
		</ChartCard>
	);
};

export default PickPieChart;
