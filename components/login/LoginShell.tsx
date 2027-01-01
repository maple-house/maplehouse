import { ReactNode, Suspense } from "react";
import Brand from "../brand/Brand";
import ROUTES from "@/constants/ROUTES";
import { Skeleton } from "../ui/skeleton";

const LoginShell = ({ children }: { children: ReactNode }) => (
	<main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-6 px-4 py-10 desktop:justify-start desktop:pt-[min(14dvh,9rem)]">
		<Brand href={ROUTES.HOME} />
		<Suspense fallback={<Skeleton className="h-96 w-full rounded-panel" />}>
			{children}
		</Suspense>
	</main>
);

export default LoginShell;
