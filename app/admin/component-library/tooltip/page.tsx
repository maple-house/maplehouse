import type { Metadata } from "next";
import { Download, Filter, MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/buttons/CustomButtons";
import IconTooltip from "@/components/tooltip/IconTooltip";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tooltip · Component library" };

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<div className="flex flex-wrap items-center gap-3">
				<IconTooltip className={theme} label="Filters">
					<Button variant="secondary" size="icon">
						<Filter />
					</Button>
				</IconTooltip>
				<IconTooltip className={theme} label="Download PDF" side="bottom">
					<Button variant="secondary" size="icon">
						<Download />
					</Button>
				</IconTooltip>
				<IconTooltip className={theme} label="Delete line" side="left">
					<Button variant="delete" size="icon">
						<Trash2 />
					</Button>
				</IconTooltip>
				<IconTooltip className={theme} label="More actions" side="right">
					<Button variant="ghost" size="icon">
						<MoreHorizontal />
					</Button>
				</IconTooltip>
			</div>
		</section>
	);
};

const TooltipLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Tooltip</h1>
				<p className="mt-1 text-body text-ink-2">
					Names an icon button after 300ms of hover, or at once on keyboard focus.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default TooltipLibraryPage;
