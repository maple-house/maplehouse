import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { TINTS } from "@/constants/TINTS";
import { cn } from "@/lib/utils";

const changes = {
	up: { icon: ArrowUp, word: "Up", colour: "text-ok" },
	down: { icon: ArrowDown, word: "Down", colour: "text-bad" },
	flat: { icon: Minus, word: "", colour: "text-ink-3" },
};

const StatCard = ({
	icon,
	tint = "slate",
	label,
	value,
	change,
	chart,
	chartSide = "bottom",
	live,
	className,
}: StatCardProps) => {
	const look = change && changes[change.direction];

	return (
		<div
			className={cn(
				"flex min-w-0 flex-col gap-3 rounded-panel bg-board p-5 text-ink shadow-card",
				className,
			)}
		>
			<div className="flex items-center gap-2.5">
				<span
					aria-hidden="true"
					className={cn(
						"grid size-9 shrink-0 place-items-center rounded-chip [&_svg]:size-4.5",
						TINTS[tint],
					)}
				>
					{icon}
				</span>
				<p className="min-w-0 text-meta text-ink-3">{label}</p>
				{live && (
					<span
						aria-hidden="true"
						className="ml-auto size-2 shrink-0 animate-pulse rounded-full bg-info"
					/>
				)}
			</div>
			<div className="flex items-center justify-between gap-3">
				<div className="grid min-w-0 gap-1">
					<p className="text-h2">{value}</p>
					{change && look && (
						<p className={cn("flex items-center gap-1 text-meta", look.colour)}>
							<look.icon aria-hidden="true" className="size-3.5 shrink-0" />
							<span>
								{look.word && <span className="sr-only">{look.word} </span>}
								{change.text}
							</span>
						</p>
					)}
				</div>
				{chartSide === "right" && chart && <div className="shrink-0">{chart}</div>}
			</div>
			{chartSide === "bottom" && chart && <div className="mt-auto">{chart}</div>}
		</div>
	);
};

export default StatCard;
