import type { ReactNode } from "react";
import PanelLayout from "@/components/sidebar/PanelLayout";

const Layout = ({ children }: { children: ReactNode }) => (
	<PanelLayout area="admin">{children}</PanelLayout>
);

export default Layout;
