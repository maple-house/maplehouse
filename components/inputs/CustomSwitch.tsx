"use client";

import { cva } from "class-variance-authority";
import { Switch as ShadcnSwitch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const switchVariants = cva(
	[
		"cursor-pointer duration-250 data-[state=unchecked]:bg-line-strong focus-visible:border-info focus-visible:ring-info/30",
		"[&>span]:duration-250 data-[state=checked]:[&>span]:translate-x-[calc(100%-2px)] dark:data-[state=unchecked]:[&>span]:bg-ink",
	],
	{
		variants: {
			variant: {
				ink: "data-[state=checked]:bg-ink",
				ok: "data-[state=checked]:bg-ok",
				info: "data-[state=checked]:bg-info",
				warn: "data-[state=checked]:bg-warn",
				bad: "data-[state=checked]:bg-bad",
			},
		},
		defaultVariants: { variant: "ink" },
	},
);

const Switch = ({
	value,
	onChange,
	label,
	sub,
	variant,
	tone,
	className,
	...props
}: SwitchProps) => {
	const control = (
		<ShadcnSwitch
			checked={value ?? false}
			onCheckedChange={onChange}
			aria-invalid={tone === "bad" || undefined}
			className={cn(switchVariants({ variant }), !label && className)}
			{...props}
		/>
	);

	if (!label) return control;

	return (
		<label
			className={cn(
				"flex w-full cursor-pointer items-center justify-between gap-4 text-body text-ink has-disabled:cursor-not-allowed has-disabled:text-ink-3",
				className,
			)}
		>
			<span className="grid min-w-0">
				{label}
				{sub && <span className="text-meta text-ink-3">{sub}</span>}
			</span>
			{control}
		</label>
	);
};

export { Switch, switchVariants };
