"use client";

import { LayoutGrid, List } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FieldGroup } from "@/components/ui/field";
import { FormField } from "@/components/inputs/FormField";
import { Input, Textarea } from "@/components/inputs/CustomInput";
import { PasswordInput } from "@/components/inputs/PasswordInput";
import { Button } from "@/components/buttons/CustomButtons";
import { DecimalInput } from "@/components/inputs/DecimalInput";
import { useEffect, useState } from "react";
import { QuantityStepper } from "@/components/inputs/QuantityStepper";
import { MobileInput } from "@/components/inputs/MobileInput";
import { OtpInput, PinInput } from "@/components/inputs/CodeInput";
import { Select } from "@/components/inputs/CustomSelect";
import { SearchSelect } from "@/components/inputs/SearchSelect";
import { MultiSelect } from "@/components/inputs/MultiSelect";
import { Checkbox } from "@/components/inputs/CustomCheckbox";
import { RadioGroup } from "@/components/inputs/CustomRadioGroup";
import { Switch } from "@/components/inputs/CustomSwitch";
import { DatePicker, DateRangePicker } from "@/components/inputs/DatePicker";
import { MonthPicker } from "@/components/inputs/MonthPicker";
import { FileUpload } from "@/components/inputs/FileUpload";
import { SegmentedControl } from "@/components/inputs/SegmentedControl";
import { TabsContent } from "@/components/ui/tabs";

// Login: narrow, centred
const loginSchema = z.object({
	email: z.email("Enter a valid email, like name@studio.in"),
	password: z.string().min(1, "Enter your password"),
});

export const LoginExample = () => {
	const form = useForm<z.infer<typeof loginSchema>>({
		resolver: zodResolver(loginSchema),
		mode: "onTouched",
		defaultValues: { email: "", password: "" },
	});

	return (
		<div className="grid place-items-center rounded-panel bg-canvas px-4 py-12">
			<form
				noValidate
				onSubmit={form.handleSubmit(() => {})}
				className="w-full max-w-sm rounded-panel bg-board p-6 shadow-card"
			>
				<h3 className="mb-1 text-h3">Partner login</h3>
				<p className="mb-6 text-meta text-ink-3">Use the email you registered with.</p>
				<FieldGroup>
					<FormField control={form.control} name="email" label="Email">
						{(f) => (
							<Input
								type="email"
								placeholder="name@studio.in"
								autoComplete="email"
								{...f}
							/>
						)}
					</FormField>
					<FormField control={form.control} name="password" label="Password">
						{(f) => <PasswordInput {...f} />}
					</FormField>
					<Button
						type="submit"
						size="lg"
						className="w-full"
						loading={form.formState.isSubmitting}
					>
						Sign in
					</Button>
				</FieldGroup>
			</form>
		</div>
	);
};

// States: hint, error, prefix, disabled
const statesSchema = z.object({
	name: z.string().min(1, "Enter the customer's name"),
	mobile: z.string().regex(/^\+91[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
	gstin: z.string(),
});

export const StatesExample = () => {
	const form = useForm<z.infer<typeof statesSchema>>({
		resolver: zodResolver(statesSchema),
		mode: "onTouched",
		defaultValues: { name: "", mobile: "+9198765", gstin: "27AABCM1234F1Z5" },
	});

	// Showcase only: start with the mobile error visible
	useEffect(() => {
		form.setError("mobile", { message: "Enter a 10-digit mobile number" });
	}, [form]);

	return (
		<FieldGroup>
			<FormField
				control={form.control}
				name="name"
				label="Customer name"
				hint="As it should appear on the invoice."
			>
				{(f) => <Input placeholder="e.g. Riya Mehta" {...f} />}
			</FormField>
			<FormField control={form.control} name="mobile" label="Mobile number">
				{(f) => <MobileInput {...f} />}
			</FormField>
			<FormField
				control={form.control}
				name="gstin"
				label="GSTIN"
				hint="Only Admin can change the GSTIN."
			>
				{(f) => <Input {...f} disabled />}
			</FormField>
		</FieldGroup>
	);
};

// Product: wide, sections, two columns
const productSchema = z.object({
	name: z.string().min(1, "Enter the product name"),
	code: z.string().min(1, "Enter the brand's product code"),
	brand: z.string().min(1, "Enter the brand"),
	mrp: z.number("Enter the MRP").positive("MRP must be more than ₹0"),
	description: z.string().max(500, "Keep it under 500 characters"),
});

const Section = ({
	title,
	hint,
	children,
}: {
	title: string;
	hint: string;
	children: React.ReactNode;
}) => {
	return (
		<section className="grid gap-6 border-t border-line pt-6 first:border-t-0 first:pt-0 lg:grid-cols-[240px_1fr]">
			<div>
				<h3 className="text-body font-semibold">{title}</h3>
				<p className="text-meta text-ink-3">{hint}</p>
			</div>
			<div className="grid gap-5 md:grid-cols-2">{children}</div>
		</section>
	);
};

export const ProductExample = () => {
	const form = useForm<z.infer<typeof productSchema>>({
		resolver: zodResolver(productSchema),
		mode: "onTouched",
		defaultValues: { name: "", code: "", brand: "", description: "" },
	});

	return (
		<form noValidate onSubmit={form.handleSubmit(() => {})} className="grid gap-6">
			<Section title="Basics" hint="What the partner sees on the catalogue.">
				<FormField control={form.control} name="name" label="Product name">
					{(f) => <Input placeholder="e.g. Merino oak" {...f} />}
				</FormField>
				<FormField
					control={form.control}
					name="code"
					label="Product code"
					hint="Printed under the swatch."
				>
					{(f) => <Input placeholder="e.g. 21045 SF" {...f} />}
				</FormField>
				<FormField control={form.control} name="brand" label="Brand">
					{(f) => <Input placeholder="e.g. Merino" {...f} />}
				</FormField>
			</Section>

			<Section title="Pricing" hint="MRP per unit, before tax.">
				<FormField control={form.control} name="mrp" label="MRP">
					{(f) => <DecimalInput symbol="₹" placeholder="2,450" unit="/ sheet" {...f} />}
				</FormField>
			</Section>

			<Section title="Details" hint="Optional. Shown on the product page.">
				<FormField
					control={form.control}
					name="description"
					label="Description"
					className="md:col-span-2"
				>
					{(f) => <Textarea placeholder="Finish, use, care…" {...f} />}
				</FormField>
			</Section>

			<div className="sticky bottom-0 -mx-5 -mb-5 flex justify-end gap-2 rounded-b-panel border-t border-line bg-board px-5 py-3">
				<Button variant="secondary" onClick={() => form.reset()}>
					Cancel
				</Button>
				<Button type="submit" loading={form.formState.isSubmitting}>
					Save product
				</Button>
			</div>
		</form>
	);
};

// Quantity Stepper
export const QuantityExample = ({ id }: { id: string }) => {
	const [quantity, setQuantity] = useState<number | null>(12);

	return <QuantityStepper id={id} value={quantity} onChange={setQuantity} />;
};

// Email code and PIN: 123456 is accepted, anything else is rejected
export const OtpExample = ({ id }: { id: string }) => {
	const [code, setCode] = useState("");
	const [status, setStatus] = useState<"idle" | "error" | "success">("idle");

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				setStatus(code === "123456" ? "success" : "error");
			}}
		>
			<OtpInput
				id={id}
				value={code}
				status={status}
				onChange={(next) => {
					setCode(next);
					if (next) setStatus("idle");
				}}
				onResend={() => {}}
			/>
			<Button type="submit" disabled={code.length < 6 || status !== "idle"}>
				Log in
			</Button>
		</form>
	);
};

export const PinExample = ({ id }: { id: string }) => {
	const [pin, setPin] = useState("");
	const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
	const [triesLeft, setTriesLeft] = useState<number>();

	return (
		<PinInput
			id={id}
			value={pin}
			status={status}
			triesLeft={triesLeft}
			onChange={(next) => {
				setPin(next);
				if (next) setStatus("idle");
			}}
			readOnly={pin.length === 6}
			onComplete={(done) =>
				setTimeout(() => {
					const ok = done === "123456";
					setStatus(ok ? "success" : "error");
					setTriesLeft(ok ? undefined : 2);
				}, 500)
			}
		/>
	);
};

// Select
export const SelectExample = ({ id }: { id: string }) => {
	const [kind, setKind] = useState("");

	return (
		<Select
			id={id}
			value={kind}
			onChange={setKind}
			placeholder="Select a kind"
			options={[
				{ value: "laminate", label: "Laminate" },
				{ value: "edge_band", label: "Edge band" },
				{ value: "louver", label: "Louver" },
				{ value: "panel", label: "Panel" },
				{ value: "ply", label: "Ply" },
				{ value: "hardware", label: "Hardware" },
				{ value: "moulding", label: "Moulding" },
				{ value: "adhesive", label: "Adhesive" },
				{ value: "flooring", label: "Flooring" },
			]}
		/>
	);
};

// Search select: brands are filtered in the browser, customers by a pretend server
const customers: SearchOption[] = [
	{ value: "c1", label: "Riya Mehta", sub: "Baner, Pune" },
	{ value: "c2", label: "Arjun Rao", sub: "Indiranagar, Bengaluru" },
	{ value: "c3", label: "Studio Kala", sub: "Bandra, Mumbai" },
	{ value: "c4", label: "Neha Kulkarni", sub: "Kothrud, Pune" },
	{ value: "c5", label: "Vikram Shah", sub: "Satellite, Ahmedabad" },
];

export const BrandExample = ({ id }: { id: string }) => {
	const [brand, setBrand] = useState("");

	return (
		<SearchSelect
			id={id}
			value={brand}
			onChange={setBrand}
			placeholder="Select a brand"
			searchPlaceholder="Search brands"
			options={[
				{ value: "b1", label: "Merino" },
				{ value: "b2", label: "Greenlam" },
				{ value: "b3", label: "CenturyPly" },
				{ value: "b4", label: "Royale Touche" },
			]}
		/>
	);
};

export const CustomerExample = ({ id }: { id: string }) => {
	const [customer, setCustomer] = useState("c1");

	return (
		<SearchSelect
			id={id}
			value={customer}
			onChange={setCustomer}
			searchPlaceholder="Search name or city"
			options={customers.slice(0, 1)}
			onSearch={async (text) => {
				await new Promise((resolve) => setTimeout(resolve, 400));
				return customers.filter((c) =>
					`${c.label} ${c.sub}`.toLowerCase().includes(text.toLowerCase()),
				);
			}}
		/>
	);
};

// Multi-select
export const MultiSelectExample = ({ id }: { id: string }) => {
	const [standards, setStandards] = useState<string[]>([]);

	return (
		<MultiSelect
			id={id}
			value={standards}
			onChange={setStandards}
			placeholder="Select standards"
			searchPlaceholder="Search standards"
			options={[
				{ value: "IS 303", label: "IS 303", sub: "Plywood for general purposes" },
				{ value: "IS 710", label: "IS 710", sub: "Marine plywood" },
				{ value: "IS 2046", label: "IS 2046", sub: "Decorative laminates" },
				{ value: "IS 5509", label: "IS 5509", sub: "Fire retardant plywood" },
			]}
		/>
	);
};

// Checkbox: the first one ticks all, and shows a dash when only some are ticked
const alerts = ["Order updates", "Price changes", "Payment reminders"];

export const CheckboxExample = () => {
	const [on, setOn] = useState<string[]>(["Order updates"]);

	return (
		<div className="grid gap-2.5">
			<Checkbox
				label="All alerts"
				value={on.length === alerts.length || (on.length > 0 && "indeterminate")}
				onChange={(checked) => setOn(checked ? alerts : [])}
			/>
			{alerts.map((alert) => (
				<Checkbox
					key={alert}
					label={alert}
					className="ml-6"
					value={on.includes(alert)}
					onChange={(checked) =>
						setOn(checked ? [...on, alert] : on.filter((a) => a !== alert))
					}
				/>
			))}
		</div>
	);
};

// Radio group: plain list, and cards for big choices
export const DeliveryExample = ({ id }: { id: string }) => {
	const [slot, setSlot] = useState("morning");

	return (
		<RadioGroup
			id={id}
			value={slot}
			onChange={setSlot}
			options={[
				{ value: "morning", label: "Morning" },
				{ value: "evening", label: "Evening" },
				{ value: "sunday", label: "Sunday", disabled: true },
			]}
		/>
	);
};

export const PaymentModeExample = ({ id }: { id: string }) => {
	const [mode, setMode] = useState("bank");

	return (
		<RadioGroup
			cards
			id={id}
			value={mode}
			onChange={setMode}
			options={[
				{ value: "bank", label: "Bank transfer", sub: "Upload the receipt after paying" },
				{ value: "cash", label: "Cash", sub: "Handed over in person" },
			]}
		/>
	);
};

// Switch: settings that apply at once
export const SwitchExample = () => {
	const [email, setEmail] = useState(true);
	const [prices, setPrices] = useState(false);

	return (
		<>
			<Switch
				label="Email alerts"
				sub="Order and payment updates"
				value={email}
				onChange={setEmail}
			/>
			<Switch label="Price change alerts" value={prices} onChange={setPrices} />
		</>
	);
};

export const SwitchColoursExample = () => {
	const [off, setOff] = useState<string[]>([]);

	return (["ink", "ok", "info", "warn", "bad"] as const).map((variant) => (
		<Switch
			key={variant}
			label={variant}
			variant={variant}
			value={!off.includes(variant)}
			onChange={(on) => setOff(on ? off.filter((v) => v !== variant) : [...off, variant])}
		/>
	));
};

// Textarea: a limit adds the count
export const ReasonExample = ({ id }: { id: string }) => {
	const [reason, setReason] = useState("");

	return (
		<Textarea
			id={id}
			value={reason}
			onChange={(e) => setReason(e.target.value)}
			maxLength={200}
			placeholder="Why is this order cancelled?"
		/>
	);
};

// Date pickers: one day, and a range for reports
export const ValidityExample = ({
	id,
	variant,
}: {
	id: string;
	variant?: DatePickerProps["variant"];
}) => {
	const [day, setDay] = useState("");

	return <DatePicker id={id} variant={variant} value={day} onChange={setDay} min="today" />;
};

export const ReportDatesExample = ({ id }: { id: string }) => {
	const [range, setRange] = useState<DayRange>();

	return (
		<DateRangePicker id={id} variant="dropdown" value={range} onChange={setRange} max="today" />
	);
};

// Month picker: monthly history export
export const ExportMonthExample = ({ id }: { id: string }) => {
	const [month, setMonth] = useState("");

	return <MonthPicker id={id} value={month} onChange={setMonth} min="2025-04" max="today" />;
};

// File upload: a pretend upload, so the page works without a server
const pretendUpload: FileUploadProps["onUpload"] = async (file, { onProgress, signal }) => {
	for (let percent = 0; percent <= 100; percent += 10) {
		if (signal.aborted) break;
		onProgress(percent);
		await new Promise((done) => setTimeout(done, 150));
	}
	return `${file.name}-${file.lastModified}`;
};

export const ReceiptExample = ({ id }: { id: string }) => {
	const [files, setFiles] = useState<string[]>([]);

	return (
		<FileUpload
			id={id}
			value={files}
			onChange={setFiles}
			onUpload={pretendUpload}
			accept={{ "application/pdf": [".pdf"], "image/jpeg": [".jpg"], "image/png": [".png"] }}
			maxMb={5}
		/>
	);
};

export const ProductImagesExample = ({ id }: { id: string }) => {
	const [files, setFiles] = useState<string[]>([]);

	return (
		<FileUpload
			id={id}
			value={files}
			onChange={setFiles}
			onUpload={pretendUpload}
			accept={{ "image/jpeg": [".jpg"], "image/png": [".png"], "image/webp": [".webp"] }}
			maxMb={10}
			maxFiles={5}
		/>
	);
};

// Segmented control: a choice, icon views, and tabs with panels
export const PeriodExample = ({ size }: Pick<SegmentedControlProps, "size">) => {
	const [period, setPeriod] = useState("week");

	return (
		<SegmentedControl
			aria-label="Period"
			size={size}
			value={period}
			onChange={setPeriod}
			options={[
				{ value: "day", label: "Day" },
				{ value: "week", label: "Week" },
				{ value: "month", label: "Month" },
			]}
		/>
	);
};

export const ViewExample = () => {
	const [view, setView] = useState("grid");

	return (
		<SegmentedControl
			aria-label="View"
			iconsOnly
			value={view}
			onChange={setView}
			options={[
				{ value: "grid", label: "Grid", icon: <LayoutGrid /> },
				{ value: "table", label: "Table", icon: <List /> },
			]}
		/>
	);
};

export const CategoryExample = () => {
	const [category, setCategory] = useState("laminates");
	const categories = [
		{ value: "laminates", label: "Laminates", count: 4210 },
		{ value: "panels", label: "Panels", count: 862 },
		{ value: "louvers", label: "Louvers", count: 148 },
		{ value: "flooring", label: "Flooring", count: 96 },
		{ value: "hardware", label: "Hardware", disabled: true },
	];

	return (
		<SegmentedControl
			aria-label="Category"
			value={category}
			onChange={setCategory}
			options={categories}
		>
			{categories.map(({ value, label }) => (
				<TabsContent key={value} value={value} className="text-body text-ink-2">
					{label} are listed here.
				</TabsContent>
			))}
		</SegmentedControl>
	);
};
