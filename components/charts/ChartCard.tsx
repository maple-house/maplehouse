import { cn } from "@/lib/utils";

const ChartCard = ({ title, description, action, footer, className, children }: ChartCardProps) => {
	return (
		<section
			className={cn(
				"flex min-w-0 flex-col gap-5 rounded-panel bg-board p-5 text-ink shadow-card",
				className,
			)}
		>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="grid gap-1">
					<h3 className="text-h3">{title}</h3>
					{description && <p className="text-body text-ink-2">{description}</p>}
				</div>
				{action}
			</div>
			{children}
			{footer && <div className="mt-auto grid gap-1 text-body text-ink-2">{footer}</div>}
		</section>
	);
};

export default ChartCard;
