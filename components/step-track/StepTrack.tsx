import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type StepState = "done" | "current" | "upcoming";

const glide = "duration-400 ease-[cubic-bezier(0.32,0.72,0,1)]";

const tones: Record<StepTone, string> = {
	grey: "var(--ink-2)",
	ink: "var(--ink)",
	lagoon: "var(--lagoon)",
	ok: "var(--ok)",
	warn: "var(--warn)",
	bad: "var(--bad)",
	info: "var(--info)",
};

const Marker = ({ n, state, small }: { n: number; state: StepState; small?: boolean }) => (
	<span
		aria-hidden="true"
		className={cn(
			"grid shrink-0 place-items-center rounded-full border-[1.5px] text-meta font-semibold transition-all *:col-start-1 *:row-start-1",
			glide,
			small ? "size-5.5" : "size-7",
			state === "done" && "border-(--done) bg-(--done) text-board",
			// Waits for the line to reach it
			state === "current" && "border-(--now) text-ink delay-150",
			state === "current" && !small && "ring-4 ring-(--now)/15",
			state === "upcoming" && "border-line-strong text-ink-3",
		)}
	>
		<span className={cn("transition-all", glide, state === "done" && "scale-50 opacity-0")}>
			{n}
		</span>
		<Check
			strokeWidth={3}
			className={cn(
				"size-3.5 transition-[clip-path]",
				glide,
				state === "done" ?
					"delay-100 [clip-path:inset(0)]"
				:	"[clip-path:inset(0_100%_0_0)]",
			)}
		/>
	</span>
);

const StepTrack = ({
	steps,
	current,
	onStepChange,
	variant = "bars",
	doneTone = "grey",
	currentTone = "ink",
	"aria-label": label,
	className,
}: StepTrackProps) => {
	const vertical = variant === "vertical";
	const pill = variant === "pill";
	const Item = onStepChange ? "button" : "div";
	const shown = Math.min(current, steps.length - 1);

	return (
		<div
			style={{ "--done": tones[doneTone], "--now": tones[currentTone] } as CSSProperties}
			className={cn("@container text-ink", className)}
		>
			<div className={cn(pill && "relative rounded-control bg-sunk p-1")}>
				{pill && (
					<span
						aria-hidden="true"
						style={{
							width: `calc((100% - 0.5rem) / ${steps.length})`,
							translate: `${shown * 100}%`,
						}}
						className={cn(
							"absolute inset-y-1 left-1 rounded-[6px] bg-raised shadow-1 transition-[translate,opacity]",
							glide,
							current >= steps.length && "opacity-0",
						)}
					/>
				)}
				<ol
					aria-label={label}
					className={cn(
						"relative",
						vertical ? "grid" : "grid auto-cols-fr grid-flow-col",
						variant === "bars" && "gap-1.5",
					)}
				>
					{steps.map(({ label, detail, disabled }, i) => {
						const state =
							i < current ? "done"
							: i === current ? "current"
							: "upcoming";

						return (
							<li
								key={label}
								className={cn("relative min-w-0", vertical && "pb-6 last:pb-0")}
							>
								<Item
									aria-current={state === "current" ? "step" : undefined}
									{...(onStepChange && {
										type: "button",
										disabled,
										onClick: () => onStepChange(i),
									})}
									className={cn(
										"group relative w-full rounded-control enabled:cursor-pointer disabled:cursor-not-allowed",
										variant === "bars" &&
											"grid content-start gap-2 text-left after:absolute after:inset-x-0 after:-inset-y-4",
										variant === "circles" &&
											"grid content-start justify-items-center gap-2",
										vertical && "flex gap-3 text-left",
										pill && "flex h-9 items-center justify-center gap-1.5 px-1",
									)}
								>
									{variant === "bars" ?
										<span
											aria-hidden="true"
											className="h-1.5 overflow-hidden rounded-full bg-line-strong"
										>
											<span
												className={cn(
													"block h-full origin-left rounded-full transition-[scale,background-color]",
													glide,
													state === "upcoming" && "scale-x-0",
													state === "current" ? "bg-(--now)" : (
														"bg-(--done)"
													),
												)}
											/>
										</span>
									:	<Marker n={i + 1} state={state} small={pill} />}
									<span
										className={cn(
											"min-w-0 text-meta transition-colors group-enabled:group-hover:text-ink",
											glide,
											vertical ? "pt-1 text-body" : "sr-only @xl:not-sr-only",
											variant === "circles" && "text-center",
											state === "done" && "text-ink-2",
											state === "current" && "font-bold text-ink",
											state === "upcoming" && "text-ink-3",
										)}
									>
										{label}
										{state === "done" && (
											<span className="sr-only"> (done)</span>
										)}
										{vertical && detail && (
											<span className="block text-meta font-medium text-ink-3">
												{detail}
											</span>
										)}
									</span>
								</Item>
								{(vertical || variant === "circles") && i < steps.length - 1 && (
									<span
										aria-hidden="true"
										className={cn(
											"absolute overflow-hidden rounded-full bg-line-strong",
											vertical ?
												"top-7 bottom-0 left-3.25 w-0.5"
											:	"top-3.25 left-[calc(50%+0.875rem)] h-0.5 w-[calc(100%-1.75rem)]",
										)}
									>
										<span
											className={cn(
												"block size-full bg-(--done) transition-[scale]",
												glide,
												vertical ? "origin-top" : "origin-left",
												state !== "done" &&
													(vertical ? "scale-y-0" : "scale-x-0"),
											)}
										/>
									</span>
								)}
							</li>
						);
					})}
				</ol>
			</div>
			{!vertical && (
				<p
					aria-hidden="true"
					className="mt-2 flex justify-between gap-3 text-meta text-ink-3 @xl:hidden"
				>
					<span className="font-bold text-ink">{steps[shown].label}</span>
					{shown + 1} of {steps.length}
				</p>
			)}
		</div>
	);
};

export default StepTrack;
