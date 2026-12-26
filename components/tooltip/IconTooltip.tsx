import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

const IconTooltip = ({ label, side, className, children }: IconTooltipProps) => {
	return (
		<Tooltip>
			<TooltipTrigger asChild aria-label={label}>
				{children}
			</TooltipTrigger>
			<TooltipContent side={side} sideOffset={6} className={cn("rounded-control", className)}>
				{label}
			</TooltipContent>
		</Tooltip>
	);
};

export default IconTooltip;
