import type { Metadata } from "next";
import KeyValueList from "@/components/key-value/KeyValueList";
import Price from "@/components/price/Price";
import Status from "@/components/status/Status";
import { formatDay } from "@/lib/helpers/date";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Key–value list · Component library" };

const examples: { title: string; groups: KeyValueListProps["groups"] }[] = [
	{
		title: "Order details",
		groups: [
			[
				{ label: "Order", value: "MH-1042" },
				{ label: "Placed on", value: formatDay("2026-12-23") },
				{ label: "Proforma", value: <Status of="proforma" value="paid" /> },
			],
			[
				{ label: "Items", value: 3 },
				{ label: "Total", value: <Price paise={12450000} className="font-semibold" /> },
			],
		],
	},
	{
		title: "Customer",
		groups: [
			[
				{ label: "Name", value: "Example Customer" },
				{ label: "Mobile", value: null },
			],
			[{ label: "Address", value: "Flat 4, Example Residency, Sample Road, Pune 411001" }],
		],
	},
	{
		title: "Distributor",
		groups: [
			[
				{ label: "Name", value: "Example Distributors" },
				{
					label: "Email",
					value: (
						<a
							href="mailto:orders@example.com"
							className="underline underline-offset-2"
						>
							orders@example.com
						</a>
					),
				},
			],
		],
	},
];

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<div className="grid items-start gap-4 desktop:grid-cols-3">
				{examples.map(({ title, groups }) => (
					<div key={title} className="grid gap-4 rounded-panel bg-board p-5 shadow-card">
						<h3 className="text-h3">{title}</h3>
						<KeyValueList groups={groups} />
					</div>
				))}
			</div>
		</section>
	);
};

const KeyValueLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Key–value list</h1>
				<p className="mt-1 text-body text-ink-2">
					The facts of one record. Related rows sit together, with a hairline between
					groups.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default KeyValueLibraryPage;
