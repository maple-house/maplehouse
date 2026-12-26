import { Archive } from "lucide-react";
import { STATUSES } from "@/constants/STATUSES";
import { cn } from "@/lib/utils";

const tones: Record<StatusLook["tone"], { pill: string; dot: string }> = {
	ok: { pill: "border-ok/25 bg-ok-soft", dot: "bg-ok" },
	warn: { pill: "border-warn/25 bg-warn-soft", dot: "bg-warn" },
	bad: { pill: "border-bad/25 bg-bad-soft", dot: "bg-bad" },
	info: { pill: "border-info/25 bg-info-soft", dot: "bg-info" },
	mute: { pill: "border-line-strong bg-mute-soft", dot: "border-[1.5px] border-mute" },
	spent: { pill: "border-line-strong bg-mute-soft", dot: "bg-mute" },
};

const Status = ({ of, value, variant = "pill", className }: StatusProps) => {
	const { label, tone } = (STATUSES[of] as Record<string, StatusLook>)[value];

	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 text-[0.8125rem] whitespace-nowrap text-ink",
				tone === "spent" && "text-ink-2",
				variant === "pill" && ["h-6 rounded-full border px-2", tones[tone].pill],
				className,
			)}
		>
			{value === "archived" ?
				<Archive aria-hidden="true" className="size-3.5 shrink-0" />
			:	<span
					aria-hidden="true"
					className={cn("size-1.75 shrink-0 rounded-full", tones[tone].dot)}
				/>
			}
			{label}
		</span>
	);
};

export default Status;
