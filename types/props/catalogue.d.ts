type CatalogueViewer = { role: "admin" } | { role: "partner"; partnerId: string };

type CataloguePageProps = {
	params: Promise<{ slug?: string[] }>;
	searchParams: Promise<SearchParams>;
};

type CatalogueProps = CataloguePageProps & { area: SidebarArea };
