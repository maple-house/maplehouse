"use client";

import * as React from "react";
import { CircleCheck, CircleX, Eye, EyeOff, Lock } from "lucide-react";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	type InputGroupProps,
} from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";
import {
	defaultPasswordRules,
	passwordRuleMet,
	type PasswordRule,
} from "@/lib/helpers/password-rules";

type PasswordInputProps = Omit<React.ComponentProps<typeof InputGroupInput>, "type"> &
	Pick<InputGroupProps, "size" | "tone">;

/** Password with a show/hide toggle. */
function PasswordInput({ size, tone, className, ...props }: PasswordInputProps) {
	const [visible, setVisible] = React.useState(false);

	return (
		<InputGroup size={size} tone={tone} className={className}>
			<InputGroupAddon>
				<Lock />
			</InputGroupAddon>
			<InputGroupInput
				type={visible ? "text" : "password"}
				autoComplete="current-password"
				aria-invalid={tone === "bad" || undefined}
				{...props}
			/>
			<InputGroupAddon align="inline-end">
				<InputGroupButton
					size="icon-xs"
					aria-label="Show password"
					aria-pressed={visible}
					onClick={() => setVisible((v) => !v)}
				>
					{visible ?
						<EyeOff />
					:	<Eye />}
				</InputGroupButton>
			</InputGroupAddon>
		</InputGroup>
	);
}

type PasswordStrengthInputProps = PasswordInputProps & {
	rules?: PasswordRule[];
	rulesTitle?: string;
};

/** New-password field: bars (one per rule) and a checklist that ticks as rules are met. */
function PasswordStrengthInput({
	rules = defaultPasswordRules,
	rulesTitle = "Must contain:",
	id,
	value,
	defaultValue,
	onChange,
	"aria-describedby": describedBy,
	...props
}: PasswordStrengthInputProps) {
	const autoId = React.useId();
	const inputId = id ?? autoId;
	const listId = `${inputId}-rules`;

	const [innerValue, setInnerValue] = React.useState(String(defaultValue ?? ""));
	const current = value !== undefined ? String(value) : innerValue;

	const met = rules.map((rule) => passwordRuleMet(rule, current));
	const metCount = met.filter(Boolean).length;
	const barColour =
		metCount === rules.length ? "bg-ok"
		: metCount / rules.length >= 0.5 ? "bg-warn"
		: "bg-bad";

	return (
		<div className="grid gap-2.5">
			<PasswordInput
				id={inputId}
				autoComplete="new-password"
				value={value}
				defaultValue={value === undefined ? defaultValue : undefined}
				onChange={(e) => {
					setInnerValue(e.target.value);
					onChange?.(e);
				}}
				aria-describedby={cn(listId, describedBy)}
				{...props}
			/>

			<div className="flex gap-1.5" aria-hidden="true">
				{rules.map((rule, i) => (
					<span
						key={rule.label}
						className={cn(
							"h-1 flex-1 rounded-full bg-line transition-colors",
							i < metCount && barColour,
						)}
					/>
				))}
			</div>

			<div id={listId} className="grid gap-1.5 text-meta">
				<p className="text-ink-2">{rulesTitle}</p>
				<ul className="grid gap-1.5">
					{rules.map((rule, i) => (
						<li
							key={rule.label}
							className={cn(
								"flex items-center gap-2",
								met[i] ? "text-ink" : "text-ink-3",
							)}
						>
							{met[i] ?
								<CircleCheck
									className="size-3.75 shrink-0 text-ok"
									aria-hidden="true"
								/>
							:	<CircleX className="size-3.75 shrink-0" aria-hidden="true" />}
							<span className="sr-only">{met[i] ? "Met: " : "Not met: "}</span>
							{rule.label}
						</li>
					))}
				</ul>
			</div>

			<p className="sr-only" aria-live="polite">
				{metCount} of {rules.length} requirements met
			</p>
		</div>
	);
}

export {
	PasswordInput,
	PasswordStrengthInput,
	type PasswordInputProps,
	type PasswordStrengthInputProps,
};
