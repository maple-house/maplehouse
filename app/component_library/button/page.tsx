import type { Metadata } from "next";
import Link from "next/link";
import {
	Archive,
	ArrowRight,
	Check,
	Download,
	Filter,
	Info,
	MoreHorizontal,
	TriangleAlert,
	Plus,
	Send,
	Trash2,
	type LucideIcon,
} from "lucide-react";
import { Button, type ButtonProps } from "@/components/bottons/CustomButtons";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Button · Component library" };

type Variant = NonNullable<ButtonProps["variant"]>;

const variants: {
	variant: Variant;
	name: string;
	note: string;
	label: string;
	icon?: LucideIcon;
}[] = [
	{ variant: "primary", name: "Primary", note: "One per screen", label: "Create proforma" },
	{ variant: "secondary", name: "Secondary", note: "Everyday actions", label: "Add customer" },
	{ variant: "ghost", name: "Ghost", note: "Toolbars, low weight", label: "Cancel" },
	{ variant: "save", name: "Save", note: "Confirm a change", label: "Save changes", icon: Check },
	{ variant: "info", name: "Info", note: "Details, help", label: "View details", icon: Info },
	{
		variant: "warn",
		name: "Warn",
		note: "Needs care, not harmful",
		label: "Mark as late",
		icon: TriangleAlert,
	},
	{
		variant: "ghost",
		name: "Archive",
		note: "Reversible put-away",
		label: "Archive",
		icon: Archive,
	},
	{
		variant: "delete",
		name: "Delete",
		note: "Removes, asks first",
		label: "Delete",
		icon: Trash2,
	},
	{
		variant: "destructive",
		name: "Destructive",
		note: "Confirm dialogs only",
		label: "Delete line",
	},
	{ variant: "link", name: "Link", note: "Inline in text", label: "View history" },
];

const states: { name: string; props: Partial<ButtonProps> }[] = [
	{ name: "Default", props: {} },
	{ name: "Disabled", props: { disabled: true } },
	{ name: "Loading", props: { loading: true } },
];

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<div className="rounded-panel bg-board p-5 shadow-card">
			<p className="mb-3 text-meta text-ink-3">{title}</p>
			{children}
		</div>
	);
}

function Sheet({ theme }: { theme: "light" | "dark" }) {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>

			<Panel title="Variants × states · hover, press and focus (Tab key) work live">
				<div className="grid grid-cols-[140px_repeat(3,minmax(0,1fr))] items-center gap-x-4 gap-y-3.5">
					<span />
					{states.map((s) => (
						<span key={s.name} className="text-meta text-ink-3">
							{s.name}
						</span>
					))}
					{variants.map((v) => (
						<div key={v.variant} className="contents">
							<span className="text-[0.84375rem] font-semibold">
								{v.name}
								<span className="block text-xs font-medium text-ink-3">
									{v.note}
								</span>
							</span>
							{states.map((s) => (
								<div key={s.name}>
									<Button variant={v.variant} {...s.props}>
										{v.icon && <v.icon />}
										{v.label}
									</Button>
								</div>
							))}
						</div>
					))}
				</div>
			</Panel>

			<div className="grid gap-4 md:grid-cols-2">
				<Panel title="Sizes · sm 32px · md 36px (default) · lg 44px (main action, phone)">
					<div className="flex flex-wrap items-center gap-3">
						<Button size="sm">Send for stock check</Button>
						<Button size="md">Send for stock check</Button>
						<Button size="lg">Send for stock check</Button>
					</div>
				</Panel>

				<Panel title="With icons">
					<div className="flex flex-wrap items-center gap-3">
						<Button>
							<Plus /> Add to requirement
						</Button>
						<Button variant="secondary">
							<Send /> Send on WhatsApp
						</Button>
						<Button variant="secondary">
							Continue <ArrowRight />
						</Button>
						<Button variant="ghost">
							<Archive /> Archive
						</Button>
						<Button variant="warn">
							<TriangleAlert /> Mark as late
						</Button>
						<Button variant={"delete"}>
							<Trash2 /> Delete
						</Button>
					</div>
				</Panel>

				<Panel title="Icon only · icon-sm 32 · icon 36 · icon-lg 44 (always with aria-label)">
					<div className="flex flex-wrap items-center gap-3">
						<Button variant="secondary" size="icon-sm" aria-label="Filters">
							<Filter />
						</Button>
						<Button variant="secondary" size="icon" aria-label="Download PDF">
							<Download />
						</Button>
						<Button size="icon-lg" aria-label="Add to requirement">
							<Plus />
						</Button>
						<Button variant="ghost" size="icon" aria-label="More actions">
							<MoreHorizontal />
						</Button>
					</div>
				</Panel>

				<Panel title="Full width (phone, bottom sheet) · asChild with a Next.js Link">
					<div className="grid gap-3">
						<Button size="lg" fullWidth>
							Create proforma · ₹1,24,500
						</Button>
						<Button asChild variant="secondary">
							<Link href="/component_library/button">View orders</Link>
						</Button>
					</div>
				</Panel>
			</div>
		</section>
	);
}

export default function ButtonLibraryPage() {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Button</h1>
				<p className="mt-1 text-body text-ink-2">
					Six variants, three sizes, icon buttons. One primary per screen.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
}
