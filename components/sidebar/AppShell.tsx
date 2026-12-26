"use client";

import { ACCOUNT_MENU, SIDEBAR } from "@/constants/SIDEBAR";
import { usePathname } from "next/navigation";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarProvider,
	SidebarTrigger,
} from "../ui/sidebar";
import { CSSProperties } from "react";
import ROUTES from "@/constants/ROUTES";
import Brand from "../brand/Brand";
import { ChevronRight } from "lucide-react";
import NavItem from "./helpers/NavItem";
import ProfileMenu from "./helpers/ProfileMenu";

const AppShell = ({ area, user, defaultOpen, children }: AppShellProps) => {
	const pathname = usePathname();
	const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

	const page = SIDEBAR[area]
		.flatMap((section) => section.items)
		.find(({ href }) => isActive(href));
	const setting = ACCOUNT_MENU[area].find(({ href }) => isActive(href));
	const trail =
		page ? [page.label]
		: setting ? ["Settings", setting.label]
		: null;

	return (
		<SidebarProvider
			defaultOpen={defaultOpen}
			style={{ "--sidebar-width": "15.5rem" } as CSSProperties}
		>
			<Sidebar collapsible="icon">
				<SidebarHeader className="px-4 pt-4 group-data-[collapsible=icon]:px-1">
					<Brand href={ROUTES.HOME} />
				</SidebarHeader>

				<SidebarContent>
					<nav aria-label="Main">
						{SIDEBAR[area].map(({ label, items }) => (
							<SidebarGroup key={label ?? items[0].label} className="py-1.5">
								{label && (
									<SidebarGroupLabel className="text-meta text-side-ink-2">
										{label}
									</SidebarGroupLabel>
								)}

								<SidebarMenu className="gap-0.5">
									{items.map((item) => (
										<NavItem
											key={item.href}
											item={item}
											active={isActive(item.href)}
										/>
									))}
								</SidebarMenu>
							</SidebarGroup>
						))}
					</nav>
				</SidebarContent>

				<SidebarFooter className="border-t border-side-line">
					<ProfileMenu user={user} area={area} />
				</SidebarFooter>
			</Sidebar>

			<SidebarInset className="min-w-0">
				<header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-board px-4">
					<SidebarTrigger className="cursor-pointer text-ink-2 max-desktop:size-11" />
					{trail && (
						<nav aria-label="Breadcrumb" className="border-l border-line pl-4">
							<ol className="flex items-center gap-1.5 text-nav text-ink-3">
								{trail.map((label, i) => (
									<li
										key={label}
										aria-current={i === trail.length - 1 ? "page" : undefined}
										className="flex items-center gap-1.5 aria-[current=page]:text-ink"
									>
										{i > 0 && (
											<ChevronRight
												className="size-3.5 text-ink-3"
												aria-hidden="true"
											/>
										)}
										{label}
									</li>
								))}
							</ol>
						</nav>
					)}
				</header>

				<div className="mx-auto w-full max-w-wide flex-1 p-4 tablet:p-7">{children}</div>
			</SidebarInset>
		</SidebarProvider>
	);
};

export default AppShell;
