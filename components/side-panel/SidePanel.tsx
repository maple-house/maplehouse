"use client";

import { X } from "lucide-react";
import { Button } from "@/components/buttons/CustomButtons";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useReturnFocus } from "@/hooks/useReturnFocus";

const SidePanel = ({
	open,
	onOpenChange,
	title,
	status,
	unsaved,
	footer,
	children,
}: SidePanelProps) => {
	const returnFocus = useReturnFocus();

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				{...returnFocus}
				showCloseButton={false}
				aria-describedby={undefined}
				// A stray click outside must not lose what was typed
				onInteractOutside={(event) => {
					if (unsaved) event.preventDefault();
				}}
				className="gap-0 shadow-2 duration-240 ease-out data-[side=right]:w-full data-[side=right]:border-line data-[side=right]:sm:max-w-120 tablet:rounded-l-screen"
			>
				<header className="flex items-center gap-3 border-b border-line py-4 pr-4 pl-6">
					<SheetTitle className="min-w-0 truncate text-h3 font-semibold">
						{title}
					</SheetTitle>
					{status}
					<SheetClose asChild>
						<Button
							variant="ghost"
							size="icon"
							aria-label="Close"
							className="ml-auto shrink-0 max-tablet:size-11"
						>
							<X aria-hidden="true" />
						</Button>
					</SheetClose>
				</header>
				<div className="min-h-0 flex-1 overflow-y-auto p-6 text-body">{children}</div>
				{footer && (
					<footer className="flex justify-end gap-2 border-t border-line px-6 py-4">
						{footer}
					</footer>
				)}
			</SheetContent>
		</Sheet>
	);
};

export default SidePanel;
