"use client";

import { useRouter } from "next/navigation";
import { ClipboardList, LayoutDashboard, Settings, UserRound } from "lucide-react";
import { Button } from "@/components/buttons/CustomButtons";
import Menu from "@/components/menu/Menu";
import ROUTES from "@/constants/ROUTES";

// Phones only. On desktop these links are words in the bar
const AccountMenu = ({ area }: NavbarProps) => {
	const router = useRouter();
	const go = (href: string) => () => router.push(href);

	return (
		<Menu
			trigger={
				<Button
					variant="ghost"
					size="icon-lg"
					aria-label="Account menu"
					className="desktop:hidden [&>svg]:transition-transform [&>svg]:duration-300 [&>svg]:ease-out data-[state=open]:[&>svg]:rotate-45"
				>
					<Settings aria-hidden="true" className="size-5.5" />
				</Button>
			}
			items={
				area === "admin" ?
					[
						{
							label: "Admin Panel",
							icon: <LayoutDashboard />,
							onSelect: go(ROUTES.ADMIN.ORDERS),
						},
					]
				:	[
						{
							label: "Requirement List",
							icon: <ClipboardList />,
							onSelect: go(ROUTES.PARTNER.REQUIREMENTS),
						},
						{
							label: "My Account",
							icon: <UserRound />,
							onSelect: go(ROUTES.PARTNER.ORDERS),
						},
					]
			}
		/>
	);
};

export default AccountMenu;
