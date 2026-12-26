import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";

const tones = {
	info: { icon: "text-info", soft: "border-info/25 bg-info-soft dark:bg-info/25" },
	ok: { icon: "text-ok", soft: "border-ok/25 bg-ok-soft dark:bg-ok/25" },
	warn: { icon: "text-warn", soft: "border-warn/25 bg-warn-soft dark:bg-warn/25" },
	bad: { icon: "text-bad", soft: "border-bad/25 bg-bad-soft dark:bg-bad/25" },
};

const Note = ({
	variant = "plain",
	tone = "info",
	icon,
	role = "note",
	title,
	description,
	className,
}: NoteProps) => {
	const colour = variant === "text" ? "text-current" : "text-ink";

	return (
		<Alert
			role={role}
			className={cn(
				"gap-y-0 rounded-chip px-4 py-3",
				tones[tone].icon,
				variant === "soft" ? tones[tone].soft : "border-0 bg-board shadow-card",
				className,
			)}
		>
			{icon}
			{title && (
				<AlertTitle className={cn("text-body font-semibold", colour)}>{title}</AlertTitle>
			)}
			{description && (
				<AlertDescription className={cn("text-body", colour)}>
					{description}
				</AlertDescription>
			)}
		</Alert>
	);
};

export default Note;
