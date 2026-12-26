"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Menu, X } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATALOGUE_MENU, catalogueHref } from "@/constants/CATALOGUE_MENU";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const pane = "h-full w-full shrink-0 overflow-y-auto overscroll-contain";
const tile =
	"relative block size-full cursor-pointer overflow-hidden bg-sunk text-left text-white outline-offset-[-4px]";

// A photo with its name on it. The dark fade keeps the white text readable on any photo
const TileContent = ({ image, label, note, sizes }: MenuTileProps) => (
	<>
		<Image src={image} alt="" fill sizes={sizes} className="object-cover" />
		<span className="absolute inset-x-0 bottom-0 flex flex-col bg-linear-to-t from-black/80 via-black/55 to-transparent px-4 pt-12 pb-3.5">
			<span className="text-[1.125rem] leading-tight font-semibold">{label}</span>
			{note && <span className="mt-0.5 text-meta">{note}</span>}
		</span>
	</>
);

const MobileMenu = ({ area }: NavbarProps) => {
	const isMobile = useIsMobile();
	const [open, setOpen] = useState(false);
	// The category stays set while its pane slides away, so it does not empty mid-slide
	const [category, setCategory] = useState(CATALOGUE_MENU[0]);
	const [inside, setInside] = useState(false);
	const backRef = useRef<HTMLButtonElement>(null);
	const tileRef = useRef<HTMLButtonElement>(null);
	const secondPane = useRef<HTMLDivElement>(null);

	const close = () => setOpen(false);

	return (
		<Sheet
			open={open && isMobile}
			onOpenChange={(next) => {
				setOpen(next);
				if (next) setInside(false);
			}}
		>
			<SheetTrigger asChild>
				<Button
					variant="ghost"
					size="icon-lg"
					aria-label="Open menu"
					className="desktop:hidden"
				>
					<Menu aria-hidden="true" className="size-5.5" />
				</Button>
			</SheetTrigger>
			<SheetContent
				side="right"
				showCloseButton={false}
				aria-describedby={undefined}
				className="gap-0 bg-side-bg duration-240 ease-out data-[side=right]:w-full data-[side=right]:border-0 data-[side=right]:sm:max-w-none"
			>
				<header className="flex h-16 shrink-0 items-center gap-1 border-b border-side-line pr-2 pl-4">
					<Button
						ref={backRef}
						variant="ghost"
						size="icon-lg"
						aria-label="Back to all categories"
						className={cn("-ml-3", !inside && "hidden")}
						onClick={() => {
							setInside(false);
							requestAnimationFrame(() =>
								tileRef.current?.focus({ preventScroll: true }),
							);
						}}
					>
						<ArrowLeft aria-hidden="true" className="size-5.5" />
					</Button>
					<SheetTitle className="text-h3 font-semibold text-ink">
						{inside ? category.label : "Catalogue"}
					</SheetTitle>
					<SheetClose asChild>
						<Button
							variant="ghost"
							size="icon-lg"
							aria-label="Close menu"
							className="ml-auto"
						>
							<X aria-hidden="true" className="size-5.5" />
						</Button>
					</SheetClose>
				</header>

				<div className="min-h-0 flex-1 overflow-hidden">
					<div
						className={cn(
							"flex h-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
							inside && "-translate-x-full",
						)}
					>
						<div inert={inside} className={pane}>
							{/* The first category is wide, and the last one too when that fills the row */}
							<ul className="grid min-h-full auto-rows-[minmax(8.5rem,1fr)] grid-cols-2 gap-0.5">
								{CATALOGUE_MENU.map((entry, i) => (
									<li
										key={entry.slug}
										className="first:col-span-2 last:even:col-span-2"
									>
										{entry.items.length > 0 ?
											<button
												ref={entry === category ? tileRef : undefined}
												type="button"
												className={tile}
												onClick={() => {
													setCategory(entry);
													setInside(true);
													secondPane.current?.scrollTo(0, 0);
													requestAnimationFrame(() =>
														backRef.current?.focus({
															preventScroll: true,
														}),
													);
												}}
											>
												<TileContent
													image={entry.image}
													label={entry.label}
													note={`${entry.items.length} types`}
													sizes={i === 0 ? "100vw" : "60vw"}
												/>
											</button>
										:	<Link
												href={catalogueHref(area, entry.slug)}
												className={tile}
												onClick={close}
											>
												<TileContent
													image={entry.image}
													label={entry.label}
													sizes="60vw"
												/>
											</Link>
										}
									</li>
								))}
							</ul>
						</div>

						<div ref={secondPane} inert={!inside} className={pane}>
							<ul className="grid auto-rows-38 grid-cols-2 gap-0.5 pb-[env(safe-area-inset-bottom)] tablet:auto-rows-56">
								<li className="col-span-2">
									<Link
										href={catalogueHref(area, category.slug)}
										className={tile}
										onClick={close}
									>
										<TileContent
											image={category.image}
											label={`All ${category.label.toLowerCase()}`}
											sizes="100vw"
										/>
									</Link>
								</li>
								{category.items.map(({ label, slug, image }) => (
									<li key={slug} className="last:even:col-span-2">
										<Link
											href={catalogueHref(area, category.slug, slug)}
											className={tile}
											onClick={close}
										>
											<TileContent image={image} label={label} sizes="60vw" />
										</Link>
									</li>
								))}
							</ul>
						</div>
					</div>
				</div>
			</SheetContent>
		</Sheet>
	);
};

export default MobileMenu;
