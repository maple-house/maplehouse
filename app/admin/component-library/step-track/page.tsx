import type { Metadata } from "next";
import { cn } from "@/lib/utils";
import StepTrackExamples from "./examples";

export const metadata: Metadata = { title: "Step track · Component library" };

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<StepTrackExamples />
		</section>
	);
};

const StepTrackLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Step track</h1>
				<p className="mt-1 text-body text-ink-2">
					How far a requirement has come. Click a step, or use Back and Next.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default StepTrackLibraryPage;
