import type { Metadata } from "next";
import { CircleCheck, Clock, Lock, RefreshCw } from "lucide-react";
import Note from "@/components/note/Note";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Note · Component library" };

const variants = [
	{ variant: "plain", title: "Plain · colour on the icon" },
	{ variant: "text", title: "Text · colour on the icon and text" },
	{ variant: "soft", title: "Soft · colour on the background" },
] as const;

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-6 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			{variants.map(({ variant, title }) => (
				<div key={variant} className="grid gap-3">
					<h3 className="text-meta text-ink-3">{title}</h3>
					<Note
						variant={variant}
						tone="ok"
						icon={<CircleCheck aria-hidden="true" />}
						title="Payment verified"
					/>
					<Note
						variant={variant}
						tone="warn"
						icon={<Clock aria-hidden="true" />}
						description="Proforma valid until 8:00 PM · 9 minutes left"
					/>
					<Note
						variant={variant}
						icon={<RefreshCw aria-hidden="true" />}
						title="Price sheet changed"
						description="Check your prices before you continue."
					/>
					<Note
						variant={variant}
						tone="bad"
						icon={<Lock aria-hidden="true" />}
						title="PIN locked"
						description={
							<>
								Too many wrong tries. <a href="#reset">Send a reset link</a>
							</>
						}
					/>
				</div>
			))}
		</section>
	);
};

const NoteLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Note</h1>
				<p className="mt-1 text-body text-ink-2">
					One sentence the user should not miss, in three looks.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default NoteLibraryPage;
