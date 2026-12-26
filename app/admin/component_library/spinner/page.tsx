import type { Metadata } from "next";
import { Download } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Spinner · Component library" };

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-6 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">In buttons</h3>
				<div className="flex flex-wrap items-center gap-3">
					<Button loading>Save changes</Button>
					<Button variant="secondary" size="icon" aria-label="Download PDF" loading>
						<Download />
					</Button>
				</div>
			</div>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">Small wait · with text</h3>
				<p className="flex items-center gap-2 text-body text-ink-2">
					<Spinner aria-hidden="true" /> Checking stock
				</p>
			</div>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">Small wait · on its own</h3>
				<Spinner className="text-ink-3" />
			</div>
		</section>
	);
};

const SpinnerLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Spinner</h1>
				<p className="mt-1 text-body text-ink-2">
					For buttons and small waits. Use a loading skeleton for whole sections.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default SpinnerLibraryPage;
