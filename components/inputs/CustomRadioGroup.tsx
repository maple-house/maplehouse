"use client";

import { RadioGroup as ShadcnRadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

const RadioGroup = ({
	id,
	options,
	value,
	onChange,
	onBlur,
	cards,
	tone,
	className,
	...props
}: RadioGroupProps) => {
	const bad = tone === "bad" || undefined;

	return (
		<ShadcnRadioGroup
			id={id}
			aria-labelledby={id && `${id}-label`}
			aria-invalid={bad}
			value={value ?? ""}
			onValueChange={onChange}
			onBlur={(e) => {
				if (!e.currentTarget.contains(e.relatedTarget)) onBlur?.(e);
			}}
			className={cn(cards ? "gap-3 tablet:grid-cols-2" : "gap-2.5", className)}
			{...props}
		>
			{options.map((option) => (
				<label
					key={option.value}
					className={cn(
						"flex cursor-pointer items-start gap-2 text-body text-ink has-disabled:cursor-not-allowed has-disabled:text-ink-3",
						cards ?
							[
								"gap-3 rounded-chip border border-line-strong bg-board px-4 py-3 transition-colors duration-150",
								"not-has-disabled:hover:bg-sunk has-data-[state=checked]:border-lagoon/60 has-data-[state=checked]:bg-lagoon-soft/50!",
								bad && "border-bad",
							]
						:	"w-fit",
					)}
				>
					<RadioGroupItem
						value={option.value}
						disabled={option.disabled}
						aria-invalid={bad}
						className={cn(
							"mt-[2.5px] cursor-pointer border-line-strong bg-board transition-colors duration-150 dark:bg-board [&_span>span]:bg-ink",
							"data-[state=checked]:border-ink data-checked:bg-board dark:data-checked:bg-board",
							"focus-visible:border-info focus-visible:ring-info/30 aria-invalid:not-focus-visible:ring-0 aria-invalid:aria-checked:border-bad",
						)}
					/>
					<span className="grid min-w-0">
						<span className={cn(cards && "font-medium")}>{option.label}</span>
						{option.sub && <span className="text-meta text-ink-3">{option.sub}</span>}
					</span>
				</label>
			))}
		</ShadcnRadioGroup>
	);
};

export { RadioGroup };
