"use client";

import UserAvatar from "@/components/avatar/UserAvatar";
import Menu from "@/components/menu/Menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { ACCOUNT_MENU } from "@/constants/SIDEBAR";
import { useSignOut } from "@/hooks/useSignOut";
import { ChevronsUpDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

const ProfileMenu = ({ user, area }: ProfileMenuProps) => {
	const router = useRouter();
	const signOut = useSignOut();
	const { isMobile, setOpenMobile } = useSidebar();

	return (
		<Menu
			side={isMobile ? "top" : "right"}
			align="end"
			trigger={
				<SidebarMenuButton
					type="button"
					size="lg"
					data-active={undefined}
					aria-label={`${user.name}, account menu`}
					className="cursor-pointer rounded-control hover:bg-sunk hover:text-side-ink data-[state=open]:bg-sunk"
				>
					<UserAvatar name={user.name} className="size-8 shrink-0" />
					<span className="grid min-w-0 flex-1">
						<span className="truncate text-nav font-semibold">{user.name}</span>
						<span className="truncate text-meta text-side-ink-2">{user.email}</span>
					</span>
					<ChevronsUpDown className="text-side-ink-2" aria-hidden="true" />
				</SidebarMenuButton>
			}
			items={[
				...ACCOUNT_MENU[area].map(({ label, icon: Icon, href }) => ({
					label,
					icon: <Icon />,
					onSelect: () => {
						setOpenMobile(false);
						router.push(href);
					},
				})),
				{ label: "Log out", icon: <LogOut />, onSelect: signOut },
			]}
		/>
	);
};

export default ProfileMenu;
