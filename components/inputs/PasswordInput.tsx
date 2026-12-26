"use client";

import { useId, useState } from "react";
import { CircleCheck, CircleX, Eye, EyeOff, Lock } from "lucide-react";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";
import { defaultPasswordRules, passwordRuleMet } from "@/lib/helpers/password-rules";

const PasswordInput = ({ size, tone, className, ...props }: PasswordInputProps) => {
	const [visible, setVisible] = useState(false);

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
};

const PasswordStrengthInput = ({
	rules = defaultPasswordRules,
	rulesTitle = "Must contain:",
	id,
	value,
	defaultValue,
	onChange,
	"aria-describedby": describedBy,
	...props
}: PasswordStrengthInputProps) => {
	const autoId = useId();
	const inputId = id ?? autoId;
	const listId = `${inputId}-rules`;

	const [innerValue, setInnerValue] = useState(String(defaultValue ?? ""));
	const current = value !== undefined ? String(value) : innerValue;

	const met = rules.map((rule) => passwordRuleMet(rule, current));
	const metCount = met.filter(Boolean).length;
	const fillWidth = `${(metCount / rules.length) * 100}%`;

	const barColour =
		metCount === rules.length ? "text-ok"
		: metCount / rules.length >= 0.5 ? "text-warn"
		: "text-bad";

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

			<div
				className={cn("relative flex gap-1.5 transition-colors duration-500", barColour)}
				aria-hidden="true"
			>
				{rules.map((rule) => (
					<div
						key={rule.label}
						className="h-1 w-full rounded-full bg-line"
						style={{ clipPath: "inset(0 round 99px)" }}
					>
						<div
							className="absolute top-0 left-0 h-full rounded-full bg-current transition-[width] duration-500 ease-out"
							style={{ width: fillWidth }}
						/>
					</div>
				))}
			</div>

			<div id={listId} className="grid gap-1.5 text-meta">
				<p className="text-ink-2">{rulesTitle}</p>
				<ul className="grid gap-1.5">
					{rules.map((rule, i) => (
						<li
							key={rule.label}
							className={cn(
								"flex items-center gap-2 transition-colors duration-200 ease-out",
								met[i] ? "text-ink" : "text-ink-3",
							)}
						>
							{met[i] ?
								<CircleCheck
									className="size-3.75 shrink-0 animate-pop text-ok"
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
};

export { PasswordInput, PasswordStrengthInput };
