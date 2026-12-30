import type { Metadata } from "next";
import Price from "@/components/price/Price";
import { formatPrice } from "@/lib/helpers/price";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Price · Component library" };

const lines = [
	{ item: "Laminate 1 mm", qty: 12, unit: "/ sheet", paise: 245050 },
	{ item: "Edge band 22 mm", qty: 150, unit: "/ m", paise: 1875 },
	{ item: "Soft-close hinge", qty: 40, unit: "/ piece", paise: 32500 },
];
const total = lines.reduce((sum, { qty, paise }) => sum + qty * paise, 0);

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<dl className="grid gap-4 rounded-panel bg-board p-5 shadow-card">
				<div className="grid gap-1">
					<dt className="text-meta text-ink-3">MRP under a swatch</dt>
					<dd>
						<Price paise={245000} unit="MRP / sheet" />
					</dd>
				</div>
				<div className="grid gap-1">
					<dt className="text-meta text-ink-3">Total</dt>
					<dd>
						<Price paise={12450000} className="text-figure" />
					</dd>
				</div>
				<div className="grid gap-1">
					<dt className="text-meta text-ink-3">Plain text, for labels and messages</dt>
					<dd>{`Create proforma · ${formatPrice(12450000)}`}</dd>
				</div>
			</dl>
			<div className="overflow-x-auto rounded-panel bg-board p-5 shadow-card">
				<table className="w-full">
					<caption className="pb-2 text-left text-meta text-ink-3">
						Invoice lines, with paise
					</caption>
					<thead className="text-meta text-ink-3">
						<tr>
							<th className="py-2 text-left">Item</th>
							<th className="px-4 py-2 text-right">Qty</th>
							<th className="px-4 py-2 text-right">Rate</th>
							<th className="py-2 text-right">Amount</th>
						</tr>
					</thead>
					<tbody>
						{lines.map(({ item, qty, unit, paise }) => (
							<tr key={item} className="border-t border-line-strong">
								<td className="py-3">{item}</td>
								<td className="px-4 py-3 text-right">{qty}</td>
								<td className="px-4 py-3 text-right">
									<Price paise={paise} unit={unit} showPaise />
								</td>
								<td className="py-3 text-right">
									<Price paise={qty * paise} showPaise />
								</td>
							</tr>
						))}
					</tbody>
					<tfoot>
						<tr className="border-t border-line-strong font-semibold">
							<th scope="row" colSpan={3} className="py-3 text-left">
								Total
							</th>
							<td className="py-3 text-right">
								<Price paise={total} showPaise />
							</td>
						</tr>
					</tfoot>
				</table>
			</div>
		</section>
	);
};

const PriceLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Price</h1>
				<p className="mt-1 text-body text-ink-2">
					Rupees with Indian grouping and the unit after. Paise show only on documents.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default PriceLibraryPage;
