"use client";

import { useState } from "react";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

const HALF = 0.5;
const FULL = 1;

const BottomSheet = ({ trigger, title, footer, children }: BottomSheetProps) => {
	const [snap, setSnap] = useState<number | string | null>(HALF);

	return (
		<Drawer
			snapPoints={[HALF, FULL]}
			activeSnapPoint={snap}
			setActiveSnapPoint={setSnap}
			fadeFromIndex={0}
			onOpenChange={(open) => {
				if (open) setSnap(HALF);
			}}
		>
			<DrawerTrigger asChild>{trigger}</DrawerTrigger>
			<DrawerContent
				aria-describedby={undefined}
				className="h-[92dvh] shadow-2 [&>div:first-child]:w-10 [&>div:first-child]:bg-line-strong data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:max-h-none data-[vaul-drawer-direction=bottom]:rounded-t-screen data-[vaul-drawer-direction=bottom]:border-line"
			>
				{/* At half, 50dvh of the sheet is below the screen: only fill the part that shows */}
				<div
					className={cn(
						"flex min-h-0 flex-col",
						snap === FULL ? "flex-1" : "h-[calc(42dvh-1.25rem)]",
					)}
				>
					<DrawerTitle className="px-4 pt-3 pb-2 text-h3 font-semibold">{title}</DrawerTitle>
					<div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 text-body">{children}</div>
					{footer && (
						<footer className="flex gap-2 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
							{footer}
						</footer>
					)}
				</div>
			</DrawerContent>
		</Drawer>
	);
};

export default BottomSheet;
