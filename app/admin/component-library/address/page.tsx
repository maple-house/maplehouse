import type { Metadata } from "next";
import AddressBlock from "@/components/address/AddressBlock";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Address block · Component library" };

const examples: { title: string; address: AddressBlockProps }[] = [
	{
		title: "Customer · every line",
		address: {
			addressLine1: "Flat 4, Example Residency",
			addressLine2: "Sample Road",
			city: "Pune",
			state: "Maharashtra",
			postalCode: "411001",
			country: "India",
		},
	},
	{
		title: "Distributor · no line 2",
		address: {
			addressLine1: "Plot 12, Example Industrial Estate",
			addressLine2: null,
			city: "Ahmedabad",
			state: "Gujarat",
			postalCode: "380001",
			country: "India",
		},
	},
	{
		title: "Brand · outside India, no state",
		address: {
			addressLine1: "1 Example Street",
			city: "Berlin",
			postalCode: "10115",
			country: "Germany",
		},
	},
	{ title: "Nothing filled", address: {} },
];

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<dl className="grid gap-6 rounded-panel bg-board p-5 shadow-card tablet:grid-cols-2">
				{examples.map(({ title, address }) => (
					<div key={title} className="grid content-start gap-1">
						<dt className="text-meta text-ink-3">{title}</dt>
						<dd>
							<AddressBlock {...address} />
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
};

const AddressLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Address block</h1>
				<p className="mt-1 text-body text-ink-2">
					Only the filled lines of an address, with a button to copy them.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default AddressLibraryPage;
