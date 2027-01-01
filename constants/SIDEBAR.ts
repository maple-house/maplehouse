import {
	ArrowLeft,
	Banknote,
	Building2,
	ClipboardCheck,
	CreditCard,
	FileText,
	Handshake,
	Landmark,
	Layers,
	LayoutDashboard,
	Package,
	ShieldCheck,
	Store,
	SunMoon,
	Tags,
	TrendingUp,
	Truck,
	UserRound,
	Users,
	Warehouse,
} from "lucide-react";
import ROUTES from "./ROUTES";

const { ADMIN, PARTNER } = ROUTES;

export const SIDEBAR: Record<SidebarArea, SidebarSection[]> = {
	admin: [
		{
			label: "Work",
			items: [
				{ label: "Dashboard", icon: LayoutDashboard, href: ADMIN.DASHBOARD },
				{ label: "Stock Checks", icon: ClipboardCheck, href: ADMIN.STOCK_CHECKS },
				{ label: "Orders", icon: Package, href: ADMIN.ORDERS },
				{ label: "Payments", icon: CreditCard, href: ADMIN.PAYMENTS },
				{ label: "Delivery", icon: Truck, href: ADMIN.DELIVERY },
				{ label: "Quotations", icon: FileText, href: ADMIN.QUOTATIONS },
			],
		},
		{
			label: "Catalogue",
			items: [
				{ label: "Browse Catalogue", icon: Store, href: ADMIN.CATALOGUE },
				{ label: "Products", icon: Layers, href: ADMIN.PRODUCTS },
				{ label: "Price Sheets", icon: Tags, href: ADMIN.PRICE_SHEETS },
				{ label: "Distributors", icon: Warehouse, href: ADMIN.DISTRIBUTORS },
			],
		},
		{
			label: "People",
			items: [
				{ label: "Partners", icon: Handshake, href: ADMIN.PARTNERS },
				{ label: "Settlements", icon: Banknote, href: ADMIN.SETTLEMENTS },
			],
		},
	],
	partner: [
		{
			items: [{ label: "Back to Catalogue", icon: ArrowLeft, href: PARTNER.CATALOGUE }],
		},
		{
			label: "Work",
			items: [
				{ label: "Orders", icon: Package, href: PARTNER.ORDERS },
				{ label: "Customers", icon: Users, href: PARTNER.CUSTOMERS },
			],
		},
		{
			label: "Money",
			items: [
				{ label: "Earnings", icon: TrendingUp, href: PARTNER.EARNINGS },
				{ label: "Settlements", icon: Banknote, href: PARTNER.SETTLEMENTS },
			],
		},
	],
};

// Opens from the name at the bottom of the sidebar
export const ACCOUNT_MENU: Record<SidebarArea, SidebarItem[]> = {
	admin: [
		{ label: "Profile", icon: UserRound, href: ADMIN.PROFILE },
		{ label: "Appearance", icon: SunMoon, href: ADMIN.APPEARANCE },
		{ label: "Company", icon: Building2, href: ADMIN.COMPANY },
		{ label: "Admins", icon: ShieldCheck, href: ADMIN.ADMINS },
	],
	partner: [
		{ label: "Profile", icon: UserRound, href: PARTNER.PROFILE },
		{ label: "Appearance", icon: SunMoon, href: PARTNER.APPEARANCE },
		{ label: "Bank Details", icon: Landmark, href: PARTNER.BANK },
		{ label: "Security", icon: ShieldCheck, href: PARTNER.SECURITY },
	],
};
