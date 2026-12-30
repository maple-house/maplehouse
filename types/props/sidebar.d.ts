import { ReactNode } from "react";

declare global {
	type SidebarArea = "admin" | "partner";

	type SidebarItem = { label: string; icon: import("lucide-react").LucideIcon; href: string };

	type SidebarSection = { label?: string; items: SidebarItem[] };

	type SidebarUser = { name: string; email: string };

	type AppShellProps = {
		area: SidebarArea;
		user: SidebarUser;
		defaultOpen?: boolean;
		children: React.ReactNode;
	};

	type PanelLayoutProps = { area: SidebarArea; children: ReactNode };

	type NavItemProps = { item: SidebarItem; active: boolean };

	type ProfileMenuProps = { user: SidebarUser; area: SidebarArea };
}

export {};
