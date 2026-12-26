"use client";

import type { CSSProperties } from "react";
import { CircleAlert, CircleCheck, CircleX, Info, X, type LucideIcon } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { Toaster as Sonner } from "sonner";
import { cn } from "@/lib/utils";

const tones = { success: "ok", info: "info", warning: "warn", error: "bad" };

const tint = Object.fromEntries(
	Object.entries(tones).flatMap(([type, tone]) => [
		[
			`--${type}-bg`,
			`light-dark(oklch(from var(--${tone}) 0.95 0.05 h), color-mix(in srgb, var(--${tone}) 18%, var(--board)))`,
		],
		[
			`--${type}-border`,
			`light-dark(oklch(from var(--${tone}) 0.75 0.15 h), color-mix(in srgb, var(--${tone}) 40%, var(--board)))`,
		],
		[`--${type}-text`, "var(--ink)"],
	]),
) as CSSProperties;

export const inkIcon = { classNames: { icon: "[&_svg]:text-ink" } };

const ToastIcon = ({ icon: Icon, className }: { icon: LucideIcon; className: string }) => (
	<span className={cn("animate-icon-in [&_svg>:not(circle)]:animate-draw", className)}>
		<Icon aria-hidden="true" className="size-5" />
	</span>
);

const Toaster = () => {
	return (
		<Sonner
			position="top-center"
			duration={5000}
			closeButton
			className="font-sans!"
			style={tint}
			icons={{
				success: (
					<ToastIcon
						icon={CircleCheck}
						className="text-ok [--draw-from:inset(29%_71%_29%_29%)]"
					/>
				),
				info: <ToastIcon icon={Info} className="text-info" />,
				warning: <ToastIcon icon={CircleAlert} className="text-warn" />,
				error: <ToastIcon icon={CircleX} className="text-bad [--draw-from:inset(50%)]" />,
				loading: <Spinner aria-hidden="true" className="size-5 text-ink-3" />,
				close: <X aria-hidden="true" className="size-3" />,
			}}
			toastOptions={{
				unstyled: true,
				classNames: {
					toast: "group flex min-h-14 w-(--width) items-center gap-3 rounded-panel border border-line bg-board py-2.5 pr-2.5 pl-4 text-ink shadow-2 data-[expanded=false]:data-[front=false]:*:opacity-0",
					icon: "relative grid size-5 shrink-0 place-items-center",
					content: "min-w-0 flex-1",
					title: "text-body font-semibold",
					description: "text-meta text-ink-2",
					actionButton:
						"h-9 shrink-0 cursor-pointer rounded-control bg-ink/7 px-3.5 text-meta font-semibold hover:bg-ink/12",
					closeButton:
						"absolute -top-2 -left-2 grid size-6 cursor-pointer place-items-center rounded-full border border-line bg-board text-ink-2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
				},
			}}
		/>
	);
};

export default Toaster;
