import { cn } from "@/lib/utils";

// Copper line that fills from the left, like the password strength bar. The parent needs the `group/fill` class
const FillUnderline = ({ active, className, children }: FillUnderlineProps) => (
	<span
		className={cn(
			"relative inline-block after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-lagoon after:transition-transform after:duration-500 after:ease-out",
			"group-hover/fill:after:scale-x-100 group-focus-visible/fill:after:scale-x-100 group-data-[state=open]/fill:after:scale-x-100",
			active && "after:scale-x-100",
			className,
		)}
	>
		{children}
	</span>
);

export default FillUnderline;
