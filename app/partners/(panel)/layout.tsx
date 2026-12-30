import type { ReactNode } from "react";
import PanelLayout from "@/components/sidebar/PanelLayout";

const Layout = ({ children }: { children: ReactNode }) => (
	<PanelLayout area="partner">{children}</PanelLayout>
);

export default Layout;
