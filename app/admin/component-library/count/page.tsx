import type { Metadata } from "next";
import { ClipboardList, CreditCard, PackageSearch, Truck, Users } from "lucide-react";
import Count from "@/components/count/Count";
import { cn } from "@/lib/utils";
import { TabCounts } from "./examples";

export const metadata: Metadata = { title: "Count · Component library" };

const items = [
	{ icon: PackageSearch, label: "Stock checks", count: { value: 12, waiting: true } },
	{ icon: CreditCard, label: "Payments", count: { value: 3, waiting: true }, current: true },
	{ icon: Truck, label: "Delivery", count: { value: 0, waiting: true } },
	{ icon: Users, label: "Partners", count: { value: 1248 } },
	{ icon: ClipboardList, label: "Requirements", count: { value: 3, of: 5 } },
];

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<div className="grid items-start gap-4 desktop:grid-cols-2">
				<div className="grid gap-4 rounded-panel bg-side-bg p-5 shadow-card">
					<h3 className="text-h3">Sidebar</h3>
					<ul className="grid max-w-56 gap-1">
						{items.map(({ icon: Icon, label, count, current }) => (
							<li
								key={label}
								className={cn(
									"flex h-9 items-center gap-2.5 rounded-control px-2.5 text-nav text-side-ink",
									current && "bg-side-active font-semibold text-lagoon-ink",
								)}
							>
								<Icon
									aria-hidden="true"
									className={cn(
										"size-4 text-side-ink-2",
										current && "text-lagoon",
									)}
								/>
								{label}
								<Count {...count} className="ml-auto" />
							</li>
						))}
					</ul>
				</div>
				<div className="grid min-w-0 gap-4 rounded-panel bg-board p-5 shadow-card">
					<h3 className="text-h3">Tabs</h3>
					<TabCounts />
				</div>
			</div>
		</section>
	);
};

const CountLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Count</h1>
				<p className="mt-1 text-body text-ink-2">
					A plain number after a label. Bold copper means work is waiting.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default CountLibraryPage;
