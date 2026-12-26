"use client";

import { SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import Link from "next/link";

const NavItem = ({ item: { label, icon: Icon, href }, active }: NavItemProps) => {
	const { setOpenMobile } = useSidebar();

	return (
		<SidebarMenuItem>
			<SidebarMenuButton
				asChild
				tooltip={label}
				data-active={active || undefined}
				className={cn(
					"h-9 cursor-pointer rounded-control text-nav group-data-[collapsible=icon]:p-1.75! max-desktop:h-11",
					active ?
						"bg-side-active font-semibold text-lagoon-ink hover:bg-side-active hover:text-lagoon-ink"
					:	"bg-transparent font-medium text-side-ink hover:bg-sunk hover:text-side-ink",
				)}
			>
				<Link
					href={href}
					aria-current={active ? "page" : undefined}
					onClick={() => setOpenMobile(false)}
				>
					<Icon
						className={cn("size-4.5!", active ? "text-lagoon" : "text-side-ink-2")}
						aria-hidden="true"
					/>
					<span>{label}</span>
				</Link>
			</SidebarMenuButton>
		</SidebarMenuItem>
	);
};

export default NavItem;
