type CatalogueViewer = { role: "admin" } | { role: "partner"; partnerId: string };

type CataloguePageProps = {
	params: Promise<{ slug?: string[] }>;
	searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type CatalogueProps = CataloguePageProps & { area: SidebarArea };
