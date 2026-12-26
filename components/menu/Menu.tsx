"use client";

import { Fragment, useRef } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Menu = ({ trigger, items, align = "end", side }: MenuProps) => {
	const triggerRef = useRef<HTMLButtonElement>(null);

	return (
		<DropdownMenu modal={false}>
			<DropdownMenuTrigger ref={triggerRef} asChild>
				{trigger}
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align={align}
				side={side}
				className="w-auto min-w-44 rounded-chip p-1 shadow-2 ring-line"
			>
				{items.map(({ label, icon, hint, danger, disabled, onSelect }, i) => (
					<Fragment key={label}>
						{danger && i > 0 && !items[i - 1].danger && (
							<DropdownMenuSeparator className="bg-line" />
						)}
						<DropdownMenuItem
							variant={danger ? "destructive" : "default"}
							disabled={disabled}
							onSelect={() => {
								// A panel opened from here gives the focus back to the trigger, not to this item
								triggerRef.current?.focus();
								onSelect();
							}}
							className="min-h-9 cursor-pointer gap-2 rounded-control px-2.5 text-body max-tablet:min-h-11"
						>
							{icon}
							{label}
							{hint && (
								<DropdownMenuShortcut className="pl-4 text-meta tracking-normal text-ink-3">
									{hint}
								</DropdownMenuShortcut>
							)}
						</DropdownMenuItem>
					</Fragment>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
};

export default Menu;
