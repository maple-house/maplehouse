import { TINTS } from "@/constants/TINTS";
import { cn } from "@/lib/utils";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "../ui/empty";

const layouts = {
	page: "min-h-96",
	grid: "col-span-full rounded-panel bg-board py-16 shadow-card",
	table: "py-10",
};

const EmptyState = ({
	variant = "page",
	tint = "slate",
	icon,
	title,
	action,
	className,
}: EmptyStateProps) => {
	return (
		<Empty className={cn(layouts[variant], className)}>
			<EmptyHeader>
				<EmptyMedia
					aria-hidden="true"
					className={cn("size-12 rounded-chip [&_svg]:size-5.5", TINTS[tint])}
				>
					{icon}
				</EmptyMedia>
				<EmptyTitle
					className={cn(
						"font-semibold tracking-normal text-ink",
						variant === "page" ? "text-h3" : "text-body",
					)}
				>
					{title}
				</EmptyTitle>
			</EmptyHeader>
			<EmptyContent>{action}</EmptyContent>
		</Empty>
	);
};

export default EmptyState;
