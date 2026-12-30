"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/buttons/CustomButtons";
import { Input } from "@/components/inputs/CustomInput";
import { SegmentedControl } from "@/components/inputs/SegmentedControl";
import KeyValueList from "@/components/key-value/KeyValueList";
import Note from "@/components/note/Note";
import Price from "@/components/price/Price";
import Status from "@/components/status/Status";
import StepPanels from "@/components/step-track/StepPanels";
import StepTrack from "@/components/step-track/StepTrack";
import Timeline from "@/components/timeline/Timeline";
import { cn } from "@/lib/utils";

const steps = [
	{ label: "Requirement", detail: "22 Dec 2026, 11:10 am" },
	{ label: "Stock check", detail: "22 Dec 2026, 2:35 pm" },
	{ label: "Proforma", detail: "Valid until 8:00 pm" },
	{ label: "Payment" },
	{ label: "Order" },
];

const panels = [
	<KeyValueList
		key="requirement"
		groups={[
			[
				{ label: "Customer", value: "Example Customer" },
				{ label: "Items", value: 3 },
				{ label: "Status", value: <Status of="requirement" value="ordered" /> },
			],
		]}
	/>,
	<Timeline
		key="stock"
		entries={[
			{
				id: 2,
				what: "Stock confirmed",
				who: "Example Distributor",
				at: new Date("2026-12-22T09:05:00Z"),
				changes: [
					{
						label: "Status",
						before: <Status of="stockCheck" value="waiting" />,
						after: <Status of="stockCheck" value="answered" />,
					},
				],
			},
			{
				id: 1,
				what: "Stock check sent",
				who: "Example Partner",
				at: new Date("2026-12-22T06:15:00Z"),
			},
		]}
	/>,
	<div key="proforma" className="grid gap-4">
		<Note
			variant="soft"
			tone="warn"
			icon={<Clock />}
			title="Proforma valid until 8:00 pm · 42 minutes left"
		/>
		<KeyValueList
			groups={[
				[
					{ label: "Proforma", value: "PF-1042" },
					{
						label: "Total",
						value: <Price paise={12450000} className="font-semibold" />,
					},
				],
			]}
		/>
	</div>,
	<label key="payment" className="grid max-w-80 gap-1.5 text-meta text-ink-2">
		Payment reference
		<Input placeholder="Type here, then change step" />
	</label>,
	<KeyValueList
		key="order"
		groups={[
			[
				{ label: "Order", value: "MH-1042" },
				{ label: "Status", value: <Status of="order" value="confirmed" /> },
			],
		]}
	/>,
	<Note key="done" variant="soft" tone="ok" icon={null} title="All steps are done." />,
];

const variants = [
	{ value: "bars", label: "Bars" },
	{ value: "circles", label: "Circles" },
	{ value: "pill", label: "Pill" },
	{ value: "vertical", label: "Vertical" },
];

const tones = [
	{ value: "grey", label: "Grey" },
	{ value: "ink", label: "Ink" },
	{ value: "lagoon", label: "Copper" },
	{ value: "ok", label: "Green" },
	{ value: "warn", label: "Amber" },
	{ value: "bad", label: "Red" },
	{ value: "info", label: "Blue" },
];

const StepTrackExamples = () => {
	const [current, setCurrent] = useState(2);
	const [variant, setVariant] = useState("circles");
	const [doneTone, setDoneTone] = useState("grey");
	const [currentTone, setCurrentTone] = useState("ink");

	const pickers = [
		{ label: "Variant", options: variants, value: variant, onChange: setVariant },
		{ label: "Done colour", options: tones, value: doneTone, onChange: setDoneTone },
		{ label: "Current colour", options: tones, value: currentTone, onChange: setCurrentTone },
	];

	return (
		<>
			<div className="flex flex-wrap gap-4">
				{pickers.map(({ label, ...picker }) => (
					<div key={label} className="grid min-w-0 gap-1.5">
						<p className="text-meta text-ink-3">{label}</p>
						<SegmentedControl aria-label={label} size="sm" {...picker} />
					</div>
				))}
			</div>
			<div className="grid gap-6 rounded-panel bg-board p-5 shadow-card">
				<div
					className={cn(
						"grid gap-6",
						variant === "vertical" && "tablet:grid-cols-[14rem_1fr]",
					)}
				>
					<StepTrack
						aria-label="Order progress"
						steps={steps}
						current={current}
						onStepChange={setCurrent}
						variant={variant as StepTrackProps["variant"]}
						doneTone={doneTone as StepTone}
						currentTone={currentTone as StepTone}
					/>
					<StepPanels current={current} panels={panels} />
				</div>
				<div className="flex justify-between gap-2">
					<Button
						variant="secondary"
						disabled={current === 0}
						onClick={() => setCurrent(current - 1)}
					>
						Back
					</Button>
					<Button
						variant="secondary"
						disabled={current === steps.length}
						onClick={() => setCurrent(current + 1)}
					>
						Next
					</Button>
				</div>
			</div>
		</>
	);
};

export default StepTrackExamples;
