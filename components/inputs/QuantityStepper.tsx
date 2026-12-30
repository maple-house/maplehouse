"use client";

import { Minus, Plus } from "lucide-react";
import { NumericFormat } from "react-number-format";
import { Button } from "@/components/buttons/CustomButtons";
import { Input } from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";

// Largest value the integer qty columns can hold.
const MAX_QUANTITY = 2_147_483_647;

const QuantityStepper = ({
	value,
	onChange,
	disabled,
	className,
	ref,
	...props
}: QuantityStepperProps) => {
	const quantity = value ?? 0;

	return (
		<div className={cn("flex items-center gap-1.5", className)}>
			<Button
				variant="secondary"
				size="icon"
				className="size-11 tablet:size-9"
				aria-label="Decrease quantity"
				disabled={disabled || quantity <= 1}
				onClick={() => onChange?.(quantity - 1)}
			>
				<Minus />
			</Button>
			<NumericFormat
				customInput={Input}
				getInputRef={ref}
				value={value ?? ""}
				onValueChange={({ floatValue }, { event }) => {
					if (event) onChange?.(floatValue ?? null);
				}}
				isAllowed={({ floatValue }) =>
					floatValue === undefined || (floatValue >= 1 && floatValue <= MAX_QUANTITY)
				}
				thousandSeparator=","
				thousandsGroupStyle="lakh"
				decimalScale={0}
				allowNegative={false}
				inputMode="numeric"
				autoComplete="off"
				disabled={disabled}
				className="h-11 w-20 px-2 text-center tabular-nums tablet:h-9"
				{...props}
			/>
			<Button
				variant="secondary"
				size="icon"
				className="size-11 tablet:size-9"
				aria-label="Increase quantity"
				disabled={disabled || quantity >= MAX_QUANTITY}
				onClick={() => onChange?.(quantity + 1)}
			>
				<Plus />
			</Button>
			<span className="sr-only" aria-live="polite">
				{value}
			</span>
		</div>
	);
};

export { QuantityStepper };
