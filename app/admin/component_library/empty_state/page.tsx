import type { Metadata } from "next";
import { ClipboardList, Layers, SearchX } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import EmptyState from "@/components/empty_state/EmptyState";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Empty state · Component library" };

const columns = ["Order", "Customer", "Status", "Total"];

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-6 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">Page · nothing here yet</h3>
				<EmptyState
					icon={<ClipboardList />}
					title="No requirements yet"
					action={<Button>New requirement</Button>}
				/>
			</div>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">Grid · catalogue</h3>
				<div className="grid grid-cols-2 gap-4 tablet:grid-cols-4">
					<EmptyState
						variant="grid"
						tint="sky"
						icon={<Layers />}
						title="No laminates match these filters"
						action={<Button variant="secondary">Clear filters</Button>}
					/>
				</div>
			</div>

			<div className="grid gap-3">
				<h3 className="text-meta text-ink-3">Table · inside one full-width cell</h3>
				<div className="overflow-x-auto rounded-panel bg-board p-2 shadow-card">
					<table className="w-full">
						<thead className="bg-sunk text-left text-meta text-ink-3">
							<tr>
								{columns.map((column) => (
									<th
										key={column}
										scope="col"
										className="px-4 py-2.5 first:rounded-l-control last:rounded-r-control"
									>
										{column}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							<tr>
								<td colSpan={columns.length}>
									<EmptyState
										variant="table"
										icon={<SearchX />}
										title="No orders match your search"
										action={
											<Button variant="secondary" size="sm">
												Clear search
											</Button>
										}
									/>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>
		</section>
	);
};

const EmptyStateLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Empty state</h1>
				<p className="mt-1 text-body text-ink-2">
					What is missing and the next step, for pages, the catalogue grid and tables.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default EmptyStateLibraryPage;
