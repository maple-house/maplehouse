"use client";

import { useRef, useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { ChevronDown } from "lucide-react";
import { Command, CommandGroup, CommandList } from "@/components/ui/command";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";

const matches = (option: SearchOption, text: string) => {
	const haystack = `${option.label} ${option.sub ?? ""}`.toLowerCase();
	return text
		.toLowerCase()
		.split(/\s+/)
		.every((word) => haystack.includes(word));
};

const SearchField = ({
	open,
	onOpenChange,
	query,
	onQueryChange,
	display,
	highlight = "",
	message,
	multiple,
	listClassName,
	placeholder,
	searchPlaceholder,
	size,
	tone,
	disabled,
	className,
	children,
	...props
}: SearchFieldProps) => {
	const fieldRef = useRef<HTMLDivElement>(null);
	const [active, setActive] = useState(highlight);

	const change = (next: boolean) => {
		if (next === open || disabled) return;
		onQueryChange("");
		if (next) setActive(highlight);
		onOpenChange(next);
	};

	return (
		<Popover open={open} onOpenChange={change}>
			<Command
				shouldFilter={false}
				value={active}
				onValueChange={setActive}
				className="h-auto overflow-visible rounded-none! bg-transparent p-0"
			>
				<PopoverAnchor asChild>
					<InputGroup
						ref={fieldRef}
						size={size}
						tone={tone}
						className={className}
						onClick={() => change(true)}
					>
						<CommandPrimitive.Input
							asChild
							value={query}
							onValueChange={(text) => {
								if (!open) change(true);
								onQueryChange(open ? text : text.replace(display, ""));
							}}
						>
							<InputGroupInput
								cmdk-input={undefined}
								aria-labelledby={undefined}
								value={open ? query : display}
								aria-expanded={open}
								aria-invalid={tone === "bad" || undefined}
								disabled={disabled}
								placeholder={open ? display || searchPlaceholder : placeholder}
								onKeyDown={(e) => {
									if (open || !["ArrowDown", "ArrowUp", "Enter"].includes(e.key))
										return;
									e.preventDefault();
									change(true);
								}}
								className="pl-3"
								{...props}
								id={props.id}
							/>
						</CommandPrimitive.Input>
						<InputGroupAddon align="inline-end" className="cursor-pointer">
							<ChevronDown aria-hidden="true" />
						</InputGroupAddon>
					</InputGroup>
				</PopoverAnchor>
				<PopoverContent
					align="start"
					className="w-(--radix-popover-trigger-width) min-w-64 overflow-hidden rounded-chip p-0 shadow-2 ring-line"
					onOpenAutoFocus={(e) => e.preventDefault()}
					onMouseDown={(e) => e.preventDefault()}
					onInteractOutside={(e) => {
						if (fieldRef.current?.contains(e.target as Node)) e.preventDefault();
					}}
					onWheel={(e) => e.stopPropagation()}
					onTouchMove={(e) => e.stopPropagation()}
				>
					<CommandList aria-multiselectable={multiple} className={listClassName}>
						<p
							role="status"
							className={cn("text-center text-meta text-ink-3", message && "py-6")}
						>
							{message}
						</p>
						{!message && <CommandGroup>{children}</CommandGroup>}
					</CommandList>
				</PopoverContent>
			</Command>
		</Popover>
	);
};

export { SearchField, matches };
