import { DecimalInput } from "@/components/inputs/DecimalInput";
import type { Metadata } from "next";
import { Mail, Search, X } from "lucide-react";
import {
	Input,
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	InputGroupTextarea,
	Textarea,
} from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";
import { PasswordInput, PasswordStrengthInput } from "@/components/inputs/PasswordInput";
import { defaultPasswordRules } from "@/lib/helpers/password-rules";
import {
	QuantityExample,
	PinExample,
	OtpExample,
	SelectExample,
	BrandExample,
	CustomerExample,
	MultiSelectExample,
	CheckboxExample,
	DeliveryExample,
	PaymentModeExample,
	SwitchExample,
	SwitchColoursExample,
	ReasonExample,
	ValidityExample,
	ReportDatesExample,
	ExportMonthExample,
	ReceiptExample,
	ProductImagesExample,
	PeriodExample,
	ViewExample,
	CategoryExample,
} from "../form-field/examples";
import { QuantityStepper } from "@/components/inputs/QuantityStepper";
import { MobileInput } from "@/components/inputs/MobileInput";
import { Select } from "@/components/inputs/CustomSelect";
import { Checkbox } from "@/components/inputs/CustomCheckbox";
import { Switch } from "@/components/inputs/CustomSwitch";
import { DatePicker } from "@/components/inputs/DatePicker";
import { ColourSwatch } from "@/components/swatch/ColourSwatch";

export const metadata: Metadata = { title: "Input · Component library" };

type Tone = "warn" | "bad";

const Field = ({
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
}) => {
	return (
		<div className="grid gap-1.5">
			<label
				id={`${id}-label`}
				htmlFor={id}
				className="text-[0.8125rem] font-semibold text-ink"
			>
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
};

const Panel = ({ title, children }: { title: string; children: React.ReactNode }) => {
	return (
		<div className="grid content-start gap-4.5 rounded-panel bg-board p-5 shadow-card">
			<p className="text-meta text-ink-3">{title}</p>
			{children}
		</div>
	);
};

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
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
						<MobileInput id={id("mobile")} />
					</Field>
					<Field
						id={id("earnings")}
						label="Desired earnings"
						hint="Share of the gap between dealer price and MRP."
					>
						<DecimalInput
							id={id("earnings")}
							value={1250}
							unit="%"
							aria-describedby={id("earnings-hint")}
						/>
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
						<DecimalInput
							id={id("p-ok")}
							value={235000}
							symbol="₹"
							unit="/ sheet"
							aria-describedby={id("p-ok-hint")}
						/>
					</Field>
					<Field
						id={id("p-warn")}
						label="Your price · confirm"
						tone="warn"
						hint="Below the usual floor. Admin will confirm this price."
					>
						<DecimalInput
							id={id("p-warn")}
							value={198000}
							symbol="₹"
							unit="/ sheet"
							tone="warn"
							aria-describedby={id("p-warn-hint")}
						/>
					</Field>
					<Field
						id={id("p-bad")}
						label="Your price · blocked"
						tone="bad"
						hint="Price cannot be below the dealer price."
					>
						<DecimalInput
							id={id("p-bad")}
							value={150000}
							symbol="₹"
							unit="/ sheet"
							tone="bad"
							aria-describedby={id("p-bad-hint")}
						/>
					</Field>
					<Field
						id={id("m-bad")}
						label="Mobile number · error"
						tone="bad"
						hint="Enter a 10-digit mobile number."
					>
						<MobileInput
							id={id("m-bad")}
							value="+9198765"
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
					<Field id={id("reason")} label="Reason">
						<ReasonExample id={id("reason")} />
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

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel title="Quantity stepper · 36, 44 on phones">
					<Field id={id("qty")} label="Quantity">
						<QuantityExample id={id("qty")} />
					</Field>
					<Field id={id("qty-off")} label="Quantity · disabled">
						<QuantityStepper id={id("qty-off")} value={12} disabled />
					</Field>
				</Panel>
				<Panel title="Email code · 123456 is accepted, others are rejected">
					<Field id={id("otp")} label="Email code">
						<OtpExample id={id("otp")} />
					</Field>
				</Panel>

				<Panel title="PIN · digits as dots, tries left">
					<Field id={id("pin")} label="PIN">
						<PinExample id={id("pin")} />
					</Field>
				</Panel>
			</div>

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel title="Select · fixed lists">
					<Field id={id("kind")} label="Product kind">
						<SelectExample id={id("kind")} />
					</Field>
					<Field
						id={id("kind-bad")}
						label="Product kind · error"
						tone="bad"
						hint="Select a product kind."
					>
						<Select
							id={id("kind-bad")}
							options={[{ value: "ply", label: "Ply" }]}
							placeholder="Select a kind"
							tone="bad"
							aria-describedby={id("kind-bad-hint")}
						/>
					</Field>
					<Field id={id("kind-off")} label="Product kind · disabled">
						<Select
							id={id("kind-off")}
							value="ply"
							options={[{ value: "ply", label: "Ply" }]}
							disabled
						/>
					</Field>
				</Panel>

				<Panel title="Search select · short list, server search">
					<Field id={id("brand")} label="Brand">
						<BrandExample id={id("brand")} />
					</Field>

					<Field id={id("customer")} label="Customer">
						<CustomerExample id={id("customer")} />
					</Field>
				</Panel>

				<Panel title="Multi-select · count in the field">
					<Field id={id("standards")} label="IS standards">
						<MultiSelectExample id={id("standards")} />
					</Field>
				</Panel>
			</div>

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel title="Checkbox · tick all, some, one">
					<CheckboxExample />
				</Panel>

				<Panel title="Checkbox · error, disabled">
					<Checkbox label="I accept the terms" tone="bad" />
					<Checkbox label="Disabled" disabled />
					<Checkbox label="Disabled, ticked" value disabled />
				</Panel>

				<Panel title="Radio group · one choice">
					<Field id={id("slot")} label="Delivery time">
						<DeliveryExample id={id("slot")} />
					</Field>
				</Panel>
			</div>

			<Panel title="Radio group · cards for big choices">
				<Field id={id("mode")} label="Payment mode">
					<PaymentModeExample id={id("mode")} />
				</Field>
			</Panel>

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel title="Switch · settings on, off">
					<SwitchExample />
				</Panel>

				<Panel title="Switch · colours">
					<SwitchColoursExample />
				</Panel>

				<Panel title="Switch · disabled">
					<Switch label="Disabled" disabled />
					<Switch label="Disabled, on" value disabled />
				</Panel>
			</div>

			<div className="grid gap-4 lg:grid-cols-3">
				<Panel title="Date picker · from today on">
					<Field id={id("validity")} label="Arrows">
						<ValidityExample id={id("validity")} />
					</Field>
					<Field id={id("validity-dropdown")} label="Month and year lists">
						<ValidityExample id={id("validity-dropdown")} variant="dropdown" />
					</Field>

					<Field id={id("validity-input")} label="Type or pick">
						<ValidityExample id={id("validity-input")} variant="input" />
					</Field>
				</Panel>

				<Panel title="Date range, month · up to today">
					<Field id={id("report")} label="Report dates">
						<ReportDatesExample id={id("report")} />
					</Field>
					<Field id={id("export-month")} label="Export month">
						<ExportMonthExample id={id("export-month")} />
					</Field>
				</Panel>

				<Panel title="Date picker · error, disabled">
					<Field
						id={id("date-bad")}
						label="Valid until · error"
						hint="Pick a date."
						tone="bad"
					>
						<DatePicker id={id("date-bad")} tone="bad" />
					</Field>
					<Field id={id("date-off")} label="Valid until · disabled">
						<DatePicker id={id("date-off")} value="2026-12-31" disabled />
					</Field>
				</Panel>
			</div>

			<div className="grid gap-4 lg:grid-cols-2">
				<Panel title="File upload · one file">
					<Field id={id("receipt")} label="Payment receipt">
						<ReceiptExample id={id("receipt")} />
					</Field>
				</Panel>

				<Panel title="File upload · many images">
					<Field id={id("images")} label="Product images">
						<ProductImagesExample id={id("images")} />
					</Field>
				</Panel>
			</div>

			<Panel title="Colour swatch · full, white, no brand name, no hex, large">
				<div className="flex flex-wrap items-center gap-3">
					<ColourSwatch family="Brown" name="Classic Walnut" hex="#6b4a32" />
					<ColourSwatch family="White" name="Frosty White" hex="#FFFFFF" />
					<ColourSwatch family="Green" hex="#4F6B52" />
					<ColourSwatch family="Multi-colour" name="Terrazzo Mix" />
					<ColourSwatch
						family="Blue"
						name="Midnight Blue"
						hex="#23324D"
						className="size-14"
					/>
				</div>
			</Panel>

			<div className="grid gap-4 lg:grid-cols-2">
				<Panel title="Segmented control · sm, md, lg, icons">
					<PeriodExample size="sm" />
					<PeriodExample />
					<PeriodExample size="lg" />
					<ViewExample />
				</Panel>

				<Panel title="Segmented control · counts, disabled, with panels">
					<CategoryExample />
				</Panel>
			</div>
		</section>
	);
};

const InputLibraryPage = () => {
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
};

export default InputLibraryPage;
