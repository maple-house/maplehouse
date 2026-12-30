"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/inputs/SegmentedControl";

export const TabCounts = () => {
	const [tab, setTab] = useState("all");

	return (
		<SegmentedControl
			aria-label="Orders"
			value={tab}
			onChange={setTab}
			options={[
				{ value: "all", label: "All", count: 1248 },
				{ value: "confirmed", label: "Confirmed", count: 36 },
				{ value: "returns", label: "Returns", count: 0 },
			]}
		/>
	);
};
