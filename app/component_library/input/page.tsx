import type { Metadata } from "next";
import { Mail, Search, X } from "lucide-react";
import {
	Input,
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	InputGroupText,
	InputGroupTextarea,
	Textarea,
} from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";
import { PasswordInput, PasswordStrengthInput } from "@/components/inputs/PasswordInput";
import { defaultPasswordRules } from "@/lib/helpers/password-rules";

export const metadata: Metadata = { title: "Input · Component library" };

type Tone = "warn" | "bad";

function Field({
	id,
	label,
	optional,
	hint,
	tone,
	children,
}: {
	id: string;
	label: string;
	optional?: boolean;
	hint?: string;
	tone?: Tone;
	children: React.ReactNode;
}) {
	return (
		<div className="grid gap-1.5">
			<label htmlFor={id} className="text-[0.8125rem] font-semibold text-ink">
				{label} {optional && <span className="font-medium text-ink-3">(optional)</span>}
			</label>
			{children}
			{hint && (
				<p
					id={`${id}-hint`}
					className={cn(
						"text-meta",
						tone === "warn" ? "text-warn"
						: tone === "bad" ? "text-bad"
						: "text-ink-3",
					)}
				>
					{hint}
				</p>
			)}
		</div>
	);
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<div className="grid content-start gap-4.5 rounded-panel bg-board p-5 shadow-card">
			<p className="text-meta text-ink-3">{title}</p>
			{children}
		</div>
	);
}

function Sheet({ theme }: { theme: "light" | "dark" }) {
	// ids must be unique on the page, and each field appears in both sheets
	const id = (name: string) => `${theme}-${name}`;

	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel title="Text input">
					<Field
						id={id("name")}
						label="Customer name"
						hint="As it should appear on the invoice."
					>
						<Input
							id={id("name")}
							placeholder="e.g. Riya Mehta"
							aria-describedby={id("name-hint")}
						/>
					</Field>
					<Field id={id("site")} label="Site name">
						<Input id={id("site")} defaultValue="Mehta residence, Baner" />
					</Field>
					<Field id={id("gstin")} label="GSTIN" hint="Only Admin can change the GSTIN.">
						<Input
							id={id("gstin")}
							defaultValue="27AABCM1234F1Z5"
							disabled
							aria-describedby={id("gstin-hint")}
						/>
					</Field>
				</Panel>

				<Panel title="Input group · prefix, icon, clear button, shortcut">
					<Field id={id("mobile")} label="Mobile number">
						<InputGroup>
							<InputGroupAddon>
								<InputGroupText>+91</InputGroupText>
							</InputGroupAddon>
							<InputGroupInput
								id={id("mobile")}
								type="tel"
								inputMode="tel"
								placeholder="98765 43210"
							/>
						</InputGroup>
					</Field>
					<Field id={id("email")} label="Email">
						<InputGroup>
							<InputGroupAddon>
								<Mail />
							</InputGroupAddon>
							<InputGroupInput
								id={id("email")}
								type="email"
								placeholder="name@studio.in"
							/>
						</InputGroup>
					</Field>
					<Field id={id("search")} label="Search">
						<InputGroup>
							<InputGroupAddon>
								<Search />
							</InputGroupAddon>
							<InputGroupInput id={id("search")} defaultValue="Merino oak" />
							<InputGroupAddon align="inline-end">
								<InputGroupButton size="icon-xs" aria-label="Clear search">
									<X />
								</InputGroupButton>
							</InputGroupAddon>
						</InputGroup>
					</Field>
					<Field id={id("find")} label="Quick find">
						<InputGroup>
							<InputGroupAddon>
								<Search />
							</InputGroupAddon>
							<InputGroupInput
								id={id("find")}
								placeholder="Search products, orders"
							/>
							<InputGroupAddon align="inline-end">
								<kbd className="rounded-md bg-sunk px-1.5 py-0.5 text-[11px] font-semibold text-ink-3">
									⌘K
								</kbd>
							</InputGroupAddon>
						</InputGroup>
					</Field>
				</Panel>

				<Panel title="Tones · price rules on a requirement line">
					<Field
						id={id("p-ok")}
						label="Your price · allowed"
						hint="Between dealer price and MRP."
					>
						<PriceInput id={id("p-ok")} value="2,350" />
					</Field>
					<Field
						id={id("p-warn")}
						label="Your price · confirm"
						tone="warn"
						hint="Below the usual floor. Admin will confirm this price."
					>
						<PriceInput id={id("p-warn")} value="1,980" tone="warn" />
					</Field>
					<Field
						id={id("p-bad")}
						label="Your price · blocked"
						tone="bad"
						hint="Price cannot be below the dealer price."
					>
						<PriceInput id={id("p-bad")} value="1,500" tone="bad" />
					</Field>
					<Field
						id={id("m-bad")}
						label="Mobile number · error"
						tone="bad"
						hint="Enter a 10-digit mobile number."
					>
						<Input
							id={id("m-bad")}
							defaultValue="98765"
							tone="bad"
							aria-describedby={id("m-bad-hint")}
						/>
					</Field>
				</Panel>
			</div>

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel title="Textarea">
					<Field id={id("address")} label="Delivery address">
						<Textarea
							id={id("address")}
							placeholder="Flat, building, street, area, city, PIN"
						/>
					</Field>
				</Panel>

				<Panel title="Input group with textarea · notes with counter">
					<Field id={id("note")} label="Note for Admin" optional>
						<InputGroup>
							<InputGroupTextarea
								id={id("note")}
								placeholder="Anything the distributor should know"
								defaultValue="Deliver after 4 PM, site has a narrow lane."
								maxLength={500}
							/>
							<InputGroupAddon
								align="block-end"
								className="justify-between text-meta"
							>
								<span>Visible to Admin only</span>
								<span>46 / 500</span>
							</InputGroupAddon>
						</InputGroup>
					</Field>
				</Panel>

				<Panel title="Sizes · sm 32 · md 36 (default) · lg 44 (phones)">
					<div className="grid grid-cols-3 items-start gap-3">
						<Field id={id("s-sm")} label="sm">
							<Input id={id("s-sm")} size="sm" placeholder="Qty" />
						</Field>
						<Field id={id("s-md")} label="md">
							<Input id={id("s-md")} placeholder="Qty" />
						</Field>
						<Field id={id("s-lg")} label="lg">
							<Input id={id("s-lg")} size="lg" placeholder="Qty" />
						</Field>
					</div>
				</Panel>
			</div>

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel title="Password · show/hide toggle">
					<Field id={id("pw")} label="Password">
						<PasswordInput id={id("pw")} placeholder="Enter password" />
					</Field>
				</Panel>

				<Panel title="New password · 3 rules = 3 bars">
					<Field id={id("pw-new")} label="New password">
						<PasswordStrengthInput id={id("pw-new")} placeholder="Enter password" />
					</Field>
				</Panel>

				<Panel title="New password · 4 rules = 4 bars">
					<Field id={id("pw-new4")} label="New password">
						<PasswordStrengthInput
							id={id("pw-new4")}
							placeholder="Enter password"
							rules={[
								...defaultPasswordRules,
								{ label: "At least 1 symbol (!@#…)", pattern: "[^A-Za-z0-9]" },
							]}
						/>
					</Field>
				</Panel>
			</div>
		</section>
	);
}

function PriceInput({ id, value, tone }: { id: string; value: string; tone?: Tone }) {
	return (
		<InputGroup tone={tone}>
			<InputGroupAddon>
				<InputGroupText>₹</InputGroupText>
			</InputGroupAddon>
			<InputGroupInput
				id={id}
				inputMode="decimal"
				defaultValue={value}
				aria-invalid={tone === "bad" || undefined}
				aria-describedby={`${id}-hint`}
			/>
			<InputGroupAddon align="inline-end">
				<InputGroupText>/ sheet</InputGroupText>
			</InputGroupAddon>
		</InputGroup>
	);
}

export default function InputLibraryPage() {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Input</h1>
				<p className="mt-1 text-body text-ink-2">
					Names, addresses, mobile numbers, prices and notes. A visible label on every
					field, one line of help under it.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
}
