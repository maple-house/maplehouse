import type { ReactNode } from "react";
import { TrendingUp } from "lucide-react";
import ChartCard from "@/components/charts/ChartCard";
import { cn } from "@/lib/utils";

type Props = {
	title: string;
	note: string;
	wide?: ReactNode;
	examples: { title: string; chart: ReactNode }[];
	children?: ReactNode;
};

const Sheet = ({ theme, wide, examples, children }: Props & { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			{wide}
			<div className="grid gap-4 tablet:grid-cols-2 desktop:grid-cols-3">
				{children}
				{examples.map(({ title, chart }) => (
					<ChartCard
						key={title}
						title={title}
						description="Orders in the last 6 months"
						footer={
							<>
								<p className="flex items-center gap-2 font-semibold text-ink">
									Up 5.2% this month
									<TrendingUp aria-hidden="true" className="size-4" />
								</p>
								<p>January to June 2026</p>
							</>
						}
					>
						{chart}
					</ChartCard>
				))}
			</div>
		</section>
	);
};

const ChartExamples = (props: Props) => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">{props.title}</h1>
				<p className="mt-1 text-body text-ink-2">
					{props.note} All numbers here are made up.
				</p>
			</header>
			<Sheet {...props} theme="light" />
			<Sheet {...props} theme="dark" />
		</main>
	);
};

export default ChartExamples;
