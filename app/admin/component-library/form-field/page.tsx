import type { Metadata } from "next";
import { cn } from "@/lib/utils";
import { LoginExample, ProductExample, StatesExample } from "./examples";

export const metadata: Metadata = { title: "Form field · Component library" };

const Panel = ({
	title,
	className,
	children,
}: {
	title: string;
	className?: string;
	children: React.ReactNode;
}) => {
	return (
		<div
			className={cn(
				"grid content-start gap-4.5 rounded-panel bg-board p-5 shadow-card",
				className,
			)}
		>
			<p className="text-meta text-ink-3">{title}</p>
			{children}
		</div>
	);
};

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
				<Panel title="Login · narrow card, centred">
					<LoginExample />
				</Panel>
				<Panel title="States · hint, error, prefix, disabled">
					<StatesExample />
				</Panel>
			</div>
			<Panel title="Product · full width, sections, two columns">
				<ProductExample />
			</Panel>
		</section>
	);
};

const FormFieldPage = () => {
	return (
		<main className="mx-auto grid max-w-6xl gap-8 p-8">
			<div>
				<h1 className="text-h2">Form field</h1>
				<p className="text-ink-3">
					One wrapper for every form: label above, one hint or error line below. Only the
					layout around it changes.
				</p>
			</div>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default FormFieldPage;
