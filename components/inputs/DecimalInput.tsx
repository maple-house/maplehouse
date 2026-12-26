"use client";

import { useState } from "react";
import { NumericFormat } from "react-number-format";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupText,
} from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";

const DecimalInput = ({
	value,
	onChange,
	symbol,
	unit,
	size,
	tone,
	className,
	ref,
	...props
}: DecimalInputProps) => {
	const [typed, setTyped] = useState<{ text: string; hundredths: number | null }>({
		text: "",
		hundredths: null,
	});
	const hundredths = value ?? null;
	const decimal = hundredths === null ? "" : String(hundredths / 100);

	return (
		<InputGroup size={size} tone={tone} className={className}>
			{symbol && (
				<InputGroupAddon>
					<InputGroupText>{symbol}</InputGroupText>
				</InputGroupAddon>
			)}
			<NumericFormat
				customInput={InputGroupInput}
				getInputRef={ref}
				valueIsNumericString
				value={typed.hundredths === hundredths ? typed.text : decimal}
				onValueChange={({ value: text, floatValue }, { event }) => {
					if (!event) return;
					const next = floatValue === undefined ? null : Math.round(floatValue * 100);
					setTyped({ text, hundredths: next });
					onChange?.(next);
				}}
				isAllowed={({ floatValue = 0 }) =>
					Number.isSafeInteger(Math.round(floatValue * 100))
				}
				thousandSeparator=","
				thousandsGroupStyle="lakh"
				decimalScale={2}
				allowNegative={false}
				inputMode="decimal"
				autoComplete="off"
				aria-invalid={tone === "bad" || undefined}
				className={cn("text-right", unit && "pr-1.5")}
				{...props}
			/>
			{unit && (
				<InputGroupAddon align="inline-end">
					<InputGroupText>{unit}</InputGroupText>
				</InputGroupAddon>
			)}
		</InputGroup>
	);
};

export { DecimalInput };
