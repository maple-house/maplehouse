"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "@/components/buttons/CustomButtons";
import { triesLeft as triesText } from "@/lib/helpers/text";
import { cn } from "@/lib/utils";

const LENGTH = 6;
const CASCADE = 20;
// How long the success animation takes, plus a moment to see the tick
export const SUCCESS_MS = 1200;
const toCode = (text: string) => text.replace(/\D/g, "").slice(0, LENGTH);

const CodeInput = ({
	value,
	onChange,
	onComplete,
	status = "idle",
	mask,
	disabled,
	readOnly,
	className,
	...props
}: CodeInputProps) => {
	const [last, setLast] = useState("");
	const [landFrom, setLandFrom] = useState(0);

	const rejecting = status === "error" && value !== "";
	const accepted = status === "success";
	const locked = disabled || readOnly || rejecting || accepted;
	const checking = readOnly && status === "idle" && value.length === LENGTH;
	const active = Math.min(value.length, LENGTH - 1);

	const clear = useEffectEvent(() => onChange(""));

	useEffect(() => {
		if (!rejecting) return;
		const timer = setTimeout(clear, 500);
		return () => clearTimeout(timer);
	}, [rejecting]);

	const commit = (next: string) => {
		if (locked || next === value) return;
		setLandFrom(Math.min(value.length, next.length));
		setLast(next + last.slice(next.length));
		onChange(next);
		if (next.length === LENGTH) onComplete?.(next);
	};

	return (
		<div
			className={cn(
				"group relative h-13 w-full max-w-76",
				status === "error" && "animate-shake",
				disabled && "opacity-50",
				className,
			)}
		>
			<div aria-hidden="true" className="flex h-full gap-1.25">
				{Array.from({ length: LENGTH }, (_, i) => {
					const filled = i < value.length;
					const shown = filled && !rejecting;
					const delay =
						rejecting ? 150 + (LENGTH - 1 - i) * CASCADE
						: filled ? Math.max(0, i - landFrom) * CASCADE
						: 0;

					return (
						<span
							key={i}
							className={cn(
								"relative grid flex-1 place-items-center rounded-[12px] transition-[color,background-color,scale,opacity] duration-200 ease-out",
								status === "error" ? "bg-bad-soft text-bad"
								: accepted ? "bg-ok-soft text-ok"
								: "bg-sunk text-ink",
								checking && "scale-94 opacity-60",
								i === active &&
									!rejecting &&
									!checking &&
									!accepted &&
									"group-focus-within:bg-ink/10 group-focus-within:ring-[1.5px] group-focus-within:ring-ink group-focus-within:ring-inset",
							)}
							style={{
								transitionDelay: checking || accepted ? `${i * 30}ms` : undefined,
							}}
						>
							{!filled && (
								<span
									className={cn(
										"absolute h-0.5 w-2.5 rounded-full bg-current opacity-25",
										i === active && "group-focus-within:hidden",
									)}
								/>
							)}
							{i === value.length && (
								<span className="absolute hidden h-5.75 w-[1.5px] animate-caret bg-ink group-focus-within:block" />
							)}
							<span
								className={cn(
									"text-[1.375rem] font-semibold transition-[translate,opacity]",
									shown ?
										"duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
									:	"translate-y-2 opacity-0 duration-200 ease-in-out",
								)}
								style={{ transitionDelay: `${delay}ms` }}
							>
								{mask ?
									<span className="block size-2.5 rounded-full bg-current" />
								:	(value[i] ?? last[i])}
							</span>
						</span>
					);
				})}
			</div>

			{/* Once the boxes are green, a strip opens over them from the middle, then the tick bounces in */}
			<span
				aria-hidden="true"
				className={cn(
					"absolute inset-0 grid place-items-center rounded-[12px] bg-ok-soft text-ok",
					accepted ?
						"transition-[clip-path] delay-280 duration-340 ease-[cubic-bezier(0.65,0,0.35,1)] [clip-path:inset(0_0_round_12px)]"
					:	"[clip-path:inset(0_50%_round_12px)]",
				)}
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					className={cn(
						"size-7",
						accepted ?
							"transition-[scale] delay-580 duration-450 ease-[cubic-bezier(0.34,2.2,0.64,1)]"
						:	"scale-40",
					)}
				>
					<path
						d="m5 12.5 4.5 4.5L19 7.5"
						pathLength={1}
						strokeWidth={2.5}
						strokeLinecap="round"
						strokeLinejoin="round"
						strokeDasharray={1}
						className={
							accepted ?
								"transition-[stroke-dashoffset] delay-580 duration-280 ease-out"
							:	"[stroke-dashoffset:1]"
						}
					/>
				</svg>
			</span>

			{/* The real input: invisible, on top. The long delay hides the browser's autofill colour. */}
			<input
				type={mask ? "password" : "text"}
				inputMode="numeric"
				autoComplete="one-time-code"
				aria-invalid={status === "error" || undefined}
				className="absolute inset-0 size-full bg-transparent text-base caret-transparent outline-none [-webkit-text-fill-color:transparent] selection:bg-transparent autofill:transition-colors autofill:delay-[9999s]"
				{...props}
				value={value}
				disabled={disabled}
				readOnly={locked}
				onChange={(e) => commit(toCode(e.target.value))}
				onPaste={(e) => {
					e.preventDefault();
					const code = toCode(e.clipboardData.getData("text"));
					if (code) commit(code);
				}}
				onSelect={(e) => {
					// Keep the cursor after the last digit; there is no editing in the middle.
					const { selectionStart, selectionEnd, value: text } = e.currentTarget;
					if (selectionStart === selectionEnd && selectionEnd !== text.length)
						e.currentTarget.setSelectionRange(text.length, text.length);
				}}
			/>
			<span className="sr-only" aria-live="polite">
				{status === "error" && "Not accepted. Enter it again."}
				{accepted && "Accepted"}
			</span>
		</div>
	);
};

const OtpInput = ({ onResend, resendAfter = 30, triesLeft, ...props }: OtpInputProps) => {
	const [sending, setSending] = useState(false);
	const [secondsLeft, setSecondsLeft] = useState(resendAfter);
	const [sends, setSends] = useState(0);

	useEffect(() => {
		// Count from the clock: browsers slow timers down while the user is in their email tab.
		const end = Date.now() + resendAfter * 1000;
		const timer = setInterval(() => {
			const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
			setSecondsLeft(left);
			if (left === 0) clearInterval(timer);
		}, 1000);
		return () => clearInterval(timer);
	}, [sends, resendAfter]);

	const resend = async () => {
		setSending(true);
		await onResend();
		setSending(false);
		setSecondsLeft(resendAfter);
		setSends((n) => n + 1);
	};

	return (
		<div className="w-full max-w-76">
			<CodeInput aria-label="Email code" {...props} />

			<div className="flex h-11 items-center justify-between gap-3">
				<p
					aria-live="polite"
					className={cn(
						"text-meta transition-colors duration-200 ease-out",
						triesLeft === undefined || triesLeft > 1 ? "text-ink-2"
						: triesLeft === 1 ? "text-warn"
						: "text-bad",
					)}
				>
					{triesLeft !== undefined && (
						<span
							key={triesLeft}
							className="inline-block animate-in duration-200 ease-out fade-in slide-in-from-bottom-1"
						>
							{triesText(triesLeft)}
						</span>
					)}
				</p>

				<Button
					variant="link"
					size="sm"
					className="h-11 disabled:text-ink-2 disabled:opacity-100"
					loading={sending}
					disabled={secondsLeft > 0 || props.readOnly}
					onClick={resend}
				>
					{secondsLeft > 0 ?
						<span>
							Resend code in{" "}
							<span className="font-bold text-ink tabular-nums">{secondsLeft} s</span>
						</span>
					:	<span className="animate-in duration-200 ease-out fade-in slide-in-from-bottom-1">
							{sending ? "Sending" : "Resend code"}
						</span>
					}
				</Button>
			</div>
		</div>
	);
};

const PinInput = ({ triesLeft, ...props }: PinInputProps) => {
	return (
		<div className="grid gap-2">
			<CodeInput mask aria-label="PIN" {...props} />
			<p aria-live="polite" className="min-h-[1.1rem] text-meta text-bad">
				{triesLeft !== undefined && triesText(triesLeft)}
			</p>
		</div>
	);
};

export { OtpInput, PinInput };
