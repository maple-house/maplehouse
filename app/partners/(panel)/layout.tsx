import AppShell from "@/components/sidebar/AppShell";
import { cookies } from "next/headers";
import { ReactNode, Suspense } from "react";

const Shell = async ({ children }: { children: ReactNode }) => {
	const open = (await cookies()).get("sidebar_state")?.value !== "false";

	return (
		<AppShell
			area="partner"
			user={{ name: "Sample Partner", email: "user@example.com" }}
			defaultOpen={open}
		>
			{children}
		</AppShell>
	);
};

const Layout = ({ children }: { children: ReactNode }) => {
	return (
		<Suspense>
			<Shell>{children}</Shell>
		</Suspense>
	);
};

export default Layout;
