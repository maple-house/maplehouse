import type { ReactNode } from "react";

declare global {
	type NoteText = NonNullable<ReactNode>;

	type NoteProps = {
		variant?: "plain" | "text" | "soft";
		tone?: "info" | "ok" | "warn" | "bad";
		icon: ReactNode;
		role?: "note" | "status" | "alert";
		className?: string;
	} & (
		| { title: NoteText; description?: ReactNode }
		| { title?: ReactNode; description?: NoteText }
	);
}

export {};
