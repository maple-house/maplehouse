"use client";

import { NumberFormatBase } from "react-number-format";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupText,
} from "@/components/inputs/CustomInput";

const toDigits = (text: string) => text.replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");

const MobileInput = ({
	value,
	onChange,
	size,
	tone,
	className,
	ref,
	...props
}: MobileInputProps) => {
	return (
		<InputGroup size={size} tone={tone} className={className}>
			<InputGroupAddon>
				<InputGroupText>+91</InputGroupText>
			</InputGroupAddon>
			<NumberFormatBase
				customInput={InputGroupInput}
				getInputRef={ref}
				type="tel"
				inputMode="tel"
				autoComplete="tel-national"
				placeholder="98765 43210"
				valueIsNumericString
				value={value?.replace("+91", "") ?? ""}
				onValueChange={({ value: digits }, { event }) => {
					if (event) onChange?.(digits && `+91${digits}`);
				}}
				format={(digits) => digits.replace(/^(\d{5})(?=\d)/, "$1 ")}
				removeFormatting={toDigits}
				isAllowed={({ value: digits }) => digits.length <= 10}
				aria-invalid={tone === "bad" || undefined}
				{...props}
			/>
		</InputGroup>
	);
};

export { MobileInput };
