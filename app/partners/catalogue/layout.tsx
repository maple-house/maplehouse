import { ReactNode, Suspense } from "react";
import Navbar from "@/components/navbar/Navbar";

const Layout = ({ children }: { children: ReactNode }) => (
	<>
		<Suspense fallback={<div className="h-16 bg-side-bg" />}>
			<Navbar area="partner" />
		</Suspense>
		<main className="mx-auto w-full max-w-wide flex-1 p-4 tablet:p-7">{children}</main>
	</>
);

export default Layout;
