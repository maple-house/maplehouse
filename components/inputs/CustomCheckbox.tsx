"use client";

import { Checkbox as ShadcnCheckbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

const Checkbox = ({ value, onChange, label, tone, className, ...props }: CheckboxProps) => {
	const box = (
		<ShadcnCheckbox
			checked={value ?? false}
			onCheckedChange={(next) => onChange?.(next === true)}
			aria-invalid={tone === "bad" || undefined}
			className={cn(
				"cursor-pointer border-line-strong bg-board dark:bg-board [&_svg]:size-3! [&_svg]:stroke-3",
				"data-[state=checked]:border-ink data-[state=checked]:bg-ink data-[state=checked]:text-board",
				"data-[state=indeterminate]:border-ink data-[state=indeterminate]:bg-ink data-[state=indeterminate]:before:h-0.5 data-[state=indeterminate]:before:w-2 data-[state=indeterminate]:before:rounded-full data-[state=indeterminate]:before:bg-board data-[state=indeterminate]:[&_svg]:hidden",
				"focus-visible:border-info focus-visible:ring-info/30 aria-invalid:not-focus-visible:ring-0 aria-invalid:aria-checked:border-bad",
				label ? "mt-[2.5px]" : className,
			)}
			{...props}
		/>
	);

	if (!label) return box;

	return (
		<label
			className={cn(
				"flex w-fit cursor-pointer items-start gap-2 text-body text-ink has-disabled:cursor-not-allowed has-disabled:text-ink-3",
				className,
			)}
		>
			{box}
			{label}
		</label>
	);
};

export { Checkbox };
