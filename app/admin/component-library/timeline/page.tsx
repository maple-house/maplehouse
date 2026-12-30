import type { Metadata } from "next";
import Price from "@/components/price/Price";
import Status from "@/components/status/Status";
import Timeline from "@/components/timeline/Timeline";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Timeline · Component library" };

const examples: { title: string; entries: TimelineProps["entries"] }[] = [
	{
		title: "Order history",
		entries: [
			{
				id: 3,
				what: "Order dispatched",
				who: "Example Admin",
				at: new Date("2026-12-23T14:30:00Z"),
				changes: [
					{
						label: "Status",
						before: <Status of="order" value="confirmed" />,
						after: <Status of="order" value="dispatched" />,
					},
				],
			},
			{
				id: 2,
				what: "Payment verified",
				who: "Example Admin",
				at: new Date("2026-12-22T06:15:00Z"),
			},
			{
				id: 1,
				what: "Order placed",
				who: "Example Partner",
				at: new Date("2026-12-22T05:40:00Z"),
			},
		],
	},
	{
		title: "Audit",
		entries: [
			{
				id: 2,
				what: "Customer updated",
				who: "Example Partner",
				at: new Date("2026-12-21T09:05:00Z"),
				changes: [
					{ label: "Mobile", before: null, after: "98765 43210" },
					{
						label: "Address",
						before: "Flat 4, Example Residency, Sample Road, Pune 411001",
						after: "Flat 9, Example Residency, Sample Road, Pune 411001",
					},
				],
			},
			{
				id: 1,
				what: "Customer added",
				who: "Example Partner",
				at: new Date("2026-12-20T11:20:00Z"),
			},
		],
	},
	{
		title: "DLP history",
		entries: [
			{
				id: 1,
				what: "DLP changed",
				who: "Example Admin",
				at: new Date("2026-12-19T20:00:00Z"),
				changes: [
					{
						label: "DLP",
						before: <Price paise={185000} />,
						after: <Price paise={192500} />,
					},
				],
			},
		],
	},
];

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<div className="grid items-start gap-4 desktop:grid-cols-3">
				{examples.map(({ title, entries }) => (
					<div key={title} className="grid gap-4 rounded-panel bg-board p-5 shadow-card">
						<h3 className="text-h3">{title}</h3>
						<Timeline entries={entries} />
					</div>
				))}
			</div>
		</section>
	);
};

const TimelineLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Timeline</h1>
				<p className="mt-1 text-body text-ink-2">
					What happened, who did it and when, with old and new values. Times are in Indian
					time.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default TimelineLibraryPage;
