import type { Metadata } from "next";
import UserAvatar from "@/components/avatar/UserAvatar";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Avatar · Component library" };

const names = [
	"Example Admin",
	"Sample Partner",
	"Demo Admin",
	"Sample Owner",
	"Madhav Wagh",
	"Kabir Shah",
	"Meera",
];

const sizes = [
	{ size: "sm", px: 25 },
	{ size: "md", px: 28 },
	{ size: "lg", px: 36 },
	{ size: "xl", px: 48 },
	{ size: "2xl", px: 64 },
] as const;

const Sheet = ({ theme }: { theme: "light" | "dark" }) => {
	return (
		<section className={cn(theme, "grid gap-4 rounded-panel bg-canvas p-6 text-ink")}>
			<h2 className="text-h3">{theme === "dark" ? "Dark" : "Light"}</h2>
			<div className="grid items-start gap-4 desktop:grid-cols-3">
				<div className="grid gap-5 rounded-panel bg-board p-5 shadow-card desktop:col-span-2">
					<h3 className="text-h3">Sizes</h3>
					{sizes.map(({ size, px }) => (
						<div key={size} className="grid gap-2">
							<p className="text-meta text-ink-3">
								{size} · {px}px
							</p>
							<div className="flex flex-wrap gap-3">
								{names.map((name) => (
									<UserAvatar key={name} name={name} size={size} />
								))}
							</div>
						</div>
					))}
				</div>
				<div className="grid gap-4 rounded-panel bg-board p-5 shadow-card">
					<h3 className="text-h3">With name</h3>
					<ul className="grid gap-3">
						{sizes.map(({ size }, i) => (
							<li key={size} className="flex min-w-0">
								<UserAvatar name={names[i]} size={size} showName />
							</li>
						))}
						<li className="flex w-36">
							<UserAvatar name="Example Interiors and Furnishings" showName />
						</li>
					</ul>
				</div>
			</div>
		</section>
	);
};

const AvatarLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Avatar</h1>
				<p className="mt-1 text-body text-ink-2">
					Initials for Partners, Admins and owners, alone or beside the name. Each name
					keeps its own colour.
				</p>
			</header>
			<Sheet theme="light" />
			<Sheet theme="dark" />
		</main>
	);
};

export default AvatarLibraryPage;
