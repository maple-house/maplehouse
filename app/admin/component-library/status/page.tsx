import type { Metadata } from "next";
import { STATUSES } from "@/constants/STATUSES";
import Status from "@/components/status/Status";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Status · Component library" };

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<dl className="grid gap-4 rounded-panel bg-board p-5 shadow-card">
				{Object.entries(STATUSES).map(([of, looks]) => (
					<div key={of} className="grid gap-2 tablet:grid-cols-[8rem_1fr]">
						<dt className="text-meta text-ink-3">{of}</dt>
						<dd className="grid gap-2">
							{(["pill", "plain"] as const).map((variant) => (
								<div
									key={variant}
									className={cn(
										"flex flex-wrap",
										variant === "pill" ? "gap-2" : "gap-x-5 gap-y-2",
									)}
								>
									{Object.keys(looks).map((value) => (
										<Status
											key={value}
											{...({ of, value, variant } as StatusProps)}
										/>
									))}
								</div>
							))}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
};

const StatusLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Status</h1>
				<p className="mt-1 text-body text-ink-2">
					A dot and a word for the state of any record. Words and tones come from one map.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default StatusLibraryPage;
