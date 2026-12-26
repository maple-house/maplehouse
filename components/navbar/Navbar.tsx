"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, LayoutDashboard, UserRound } from "lucide-react";
import { NavigationMenu } from "radix-ui";
import Brand from "@/components/brand/Brand";
import AccountMenu from "@/components/navbar/helpers/AccountMenu";
import CategoryPanel from "@/components/navbar/helpers/CategoryPanel";
import FillUnderline from "@/components/navbar/helpers/FillUnderline";
import MobileMenu from "@/components/navbar/helpers/MobileMenu";
import { CATALOGUE_MENU, catalogueHref } from "@/constants/CATALOGUE_MENU";
import PanelPhoto from "@/components/navbar/helpers/PanelPhoto";
import { panelMotion } from "@/components/navbar/helpers/panelMotion";
import ROUTES from "@/constants/ROUTES";
import { cn } from "@/lib/utils";

const word =
	"group/fill flex h-full cursor-pointer items-center px-2 text-[0.9375rem] font-medium whitespace-nowrap text-side-ink outline-offset-[-6px] min-[1200px]:px-3 wide:px-4";

const Navbar = ({ area }: NavbarProps) => {
	const routes = ROUTES[area === "admin" ? "ADMIN" : "PARTNER"];
	const AccountIcon = area === "admin" ? LayoutDashboard : UserRound;
	const [open, setOpen] = useState("");
	const [photo, setPhoto] = useState("");
	const pathname = usePathname();
	const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

	return (
		<header className="sticky top-0 z-40">
			<NavigationMenu.Root
				aria-label="Catalogue"
				delayDuration={100}
				value={open}
				onValueChange={(slug) => {
					setOpen(slug);
					const category = CATALOGUE_MENU.find((entry) => entry.slug === slug);
					if (category) setPhoto(category.image);
				}}
			>
				<div className="relative z-10 flex h-16 items-center border-b border-side-line bg-side-bg">
					<Brand href={routes.CATALOGUE} className="ml-4 desktop:ml-7" />

					<div className="ml-3 hidden h-full desktop:block wide:ml-6 [&>div]:h-full">
						<NavigationMenu.List className="flex h-full">
							{CATALOGUE_MENU.map((category) => {
								const href = catalogueHref(area, category.slug);
								const label = (
									<FillUnderline
										active={isActive(href)}
										className="flex h-full items-center after:bottom-0"
									>
										{category.label}
									</FillUnderline>
								);

								return (
									<NavigationMenu.Item key={category.slug} value={category.slug}>
										{category.items.length > 0 ?
											<>
												<NavigationMenu.Trigger
													className={word}
													// Hover has already opened it, so a mouse click must not close it again
													onClick={(event) => {
														if (
															event.detail > 0 &&
															event.currentTarget.dataset.state === "open"
														)
															event.preventDefault();
													}}
												>
													{label}
												</NavigationMenu.Trigger>
												<NavigationMenu.Content className="absolute inset-x-0 top-0 data-[motion^=from-]:z-10 data-[motion^=from-]:animate-in data-[motion^=from-]:duration-200 data-[motion^=from-]:fade-in-0 data-[motion^=to-]:animate-out data-[motion^=to-]:duration-100 data-[motion^=to-]:fill-mode-forwards data-[motion^=to-]:fade-out-0">
													<CategoryPanel
														area={area}
														category={category}
														onShow={setPhoto}
													/>
												</NavigationMenu.Content>
											</>
										:	<NavigationMenu.Link asChild>
												<Link href={href} className={word}>
													{label}
												</Link>
											</NavigationMenu.Link>
										}
									</NavigationMenu.Item>
								);
							})}
						</NavigationMenu.List>
					</div>

					<div className="ml-auto flex h-full items-center pr-2 desktop:pr-4">
						{area === "partner" && (
							<Link
								href={ROUTES.PARTNER.REQUIREMENTS}
								className={cn(word, "gap-2 max-desktop:hidden")}
							>
								<ClipboardList aria-hidden="true" className="size-4.5 text-side-ink-2" />
								<FillUnderline className="flex h-full items-center after:bottom-0">
									Requirement List
								</FillUnderline>
							</Link>
						)}
						<Link href={routes.ORDERS} className={cn(word, "gap-2 max-desktop:hidden")}>
							<AccountIcon aria-hidden="true" className="size-4.5 text-side-ink-2" />
							<FillUnderline className="flex h-full items-center after:bottom-0">
								{area === "admin" ? "Admin Panel" : "My Account"}
							</FillUnderline>
						</Link>
						<AccountMenu area={area} />
						<MobileMenu area={area} />
					</div>
				</div>

				<NavigationMenu.Viewport
					// Stays mounted so that a panel caught halfway turns around smoothly
					forceMount
					className={cn(
						"absolute inset-x-0 top-full h-104 overflow-hidden border-b border-side-line bg-side-bg shadow-2 max-desktop:hidden",
						panelMotion(!!open),
					)}
				/>
				<PanelPhoto open={open} photo={photo} />
			</NavigationMenu.Root>
		</header>
	);
};

export default Navbar;
