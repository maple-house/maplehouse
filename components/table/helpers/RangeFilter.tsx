"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { DateRangePicker } from "@/components/inputs/DatePicker";
import { DecimalInput } from "@/components/inputs/DecimalInput";
import { isDay } from "@/lib/helpers/date";
import { readRange } from "@/lib/helpers/table-query";

const toNumber = (text: string) => (text && Number.isFinite(Number(text)) ? Number(text) : null);

const NumberRange = ({ label, range, value, onChange }: RangeFilterProps) => {
	const [draft, setDraft] = useState(value);
	const [sent, setSent] = useState(value);
	const [seen, setSeen] = useState(value);

	// Changed from outside, such as "Clear" or the Back button
	if (value !== seen) {
		setSeen(value);
		if (value !== sent) {
			setSent(value);
			setDraft(value);
		}
	}

	const { from, to } = readRange(draft);
	const ends = [toNumber(from), toNumber(to)];
	const wrong = ends[0] !== null && ends[1] !== null && ends[0] > ends[1];
	const showError = wrong && draft === sent;

	const send = useEffectEvent(() => {
		setSent(draft);
		if (!wrong) onChange(draft);
	});

	// Waits for typing to stop
	useEffect(() => {
		if (draft === sent) return;
		const timer = setTimeout(() => send(), 400);
		return () => clearTimeout(timer);
	}, [draft, sent]);

	// DecimalInput counts in hundredths, and plain numbers do not
	const scale = range.type === "number" ? 100 : 1;

	return (
		<div className="grid gap-1.5">
			<div className="grid grid-cols-2 gap-2">
				{["From", "To"].map((end, i) => (
					<DecimalInput
						key={end}
						aria-label={`${label} ${end.toLowerCase()}`}
						placeholder={end}
						symbol={range.symbol}
						unit={range.unit}
						tone={showError ? "bad" : "default"}
						value={ends[i] === null ? null : ends[i] * scale}
						onChange={(next) => {
							const text = next === null ? "" : String(next / scale);
							const both = i === 0 ? [text, to] : [from, text];
							setDraft(both.some(Boolean) ? both.join("..") : "");
						}}
					/>
				))}
			</div>
			{showError && (
				<p role="alert" className="text-meta text-bad">
					From can’t be more than To
				</p>
			)}
		</div>
	);
};

const RangeFilter = (props: RangeFilterProps) => {
	const { label, range, value, onChange } = props;
	if (range.type !== "date") return <NumberRange {...props} />;

	const { from, to } = readRange(value);
	return (
		<DateRangePicker
			aria-label={label}
			placeholder="Any dates"
			value={isDay(from) && isDay(to) ? { from, to } : null}
			onChange={(days) => onChange(`${days.from}..${days.to}`)}
		/>
	);
};

export default RangeFilter;
