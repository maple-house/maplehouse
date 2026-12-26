import { X } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import { cn } from "@/lib/utils";

const ActionBar = ({ text, count, tone, onClear, children }: ActionBarProps) => {
	return (
		<div className="pointer-events-auto flex max-w-full animate-in flex-wrap items-center gap-1 rounded-chip bg-raised p-1.5 shadow-2 ring-1 ring-line-strong duration-200 fade-in slide-in-from-bottom-2 max-tablet:w-full">
			<div className="flex items-center gap-2 pr-2 max-tablet:w-full">
				{onClear && (
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label="Clear selection"
						onClick={onClear}
						className="max-tablet:size-11"
					>
						<X aria-hidden="true" />
					</Button>
				)}
				<p
					role="status"
					className={cn(
						"flex items-center gap-2 text-body font-semibold",
						!onClear && "pl-2.5",
						tone === "bad" && "text-bad",
					)}
				>
					{count !== undefined && (
						<span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-meta text-board tabular-nums">
							{count.toLocaleString("en-IN")}
						</span>
					)}
					{text}
				</p>
			</div>
			<span aria-hidden="true" className="mr-1 h-5 w-px bg-ink/15 max-tablet:hidden" />
			{children}
		</div>
	);
};

export default ActionBar;
