import { requireRole } from "@/lib/auth/viewer";
import { cookies } from "next/headers";
import AppShell from "./AppShell";
import { Suspense } from "react";

const Shell = async ({ area, children }: PanelLayoutProps) => {
	const { firstName, lastName, email } = await requireRole(area);
	const open = (await cookies()).get("sidebar_state")?.value !== "false";

	return (
		<AppShell area={area} user={{ name: `${firstName} ${lastName}`, email }} defaultOpen={open}>
			{children}
		</AppShell>
	);
};

const PanelLayout = (props: PanelLayoutProps) => (
	<Suspense>
		<Shell {...props} />
	</Suspense>
);

export default PanelLayout;
