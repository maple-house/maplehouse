import { cn } from "@/lib/utils";

const Count = ({ value, of, waiting, className }: CountProps) => {
	const due = waiting && value > 0;

	return (
		<span
			className={cn(
				"whitespace-nowrap tabular-nums",
				due ? "font-bold text-lagoon" : "font-medium text-ink-3",
				className,
			)}
		>
			{value.toLocaleString("en-IN")}
			{of !== undefined && ` of ${of.toLocaleString("en-IN")}`}
			{due && <span className="sr-only"> waiting</span>}
		</span>
	);
};

export default Count;
