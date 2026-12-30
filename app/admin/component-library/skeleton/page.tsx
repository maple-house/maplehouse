import type { Metadata } from "next";
import { GridSkeleton, PageSkeleton, TableSkeleton } from "@/components/skeleton/Skeletons";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Loading skeleton · Component library" };

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-6 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">Page</h3>
				<PageSkeleton />
			</div>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">Grid · catalogue</h3>
				<div className="grid grid-cols-2 gap-4 tablet:grid-cols-4">
					<GridSkeleton count={4} />
				</div>
			</div>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">Table</h3>
				<TableSkeleton columns={4} rows={4} />
			</div>
		</section>
	);
};

const SkeletonLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Loading skeleton</h1>
				<p className="mt-1 text-body text-ink-2">
					Grey shapes in the real layout, for pages, the catalogue grid and tables.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default SkeletonLibraryPage;
