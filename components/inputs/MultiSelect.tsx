"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { CommandItem } from "@/components/ui/command";
import { matches, SearchField } from "@/components/inputs/helpers/SearchField";
import { cn } from "@/lib/utils";

const MultiSelect = ({
	options,
	value,
	onChange,
	placeholder = "Select",
	searchPlaceholder = "Search",
	...props
}: MultiSelectProps) => {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const chosen = value ?? [];
	const list = options.filter((option) => matches(option, query.trim()));

	return (
		<SearchField
			multiple
			open={open}
			onOpenChange={setOpen}
			query={query}
			onQueryChange={setQuery}
			display={chosen.length > 0 ? `${chosen.length} selected` : ""}
			message={list.length === 0 ? "No results" : ""}
			placeholder={placeholder}
			searchPlaceholder={searchPlaceholder}
			{...props}
		>
			{list.map((option) => {
				const checked = chosen.includes(option.value);
				return (
					<CommandItem
						key={option.value}
						value={option.value}
						aria-checked={checked}
						onSelect={() =>
							onChange?.(
								checked ?
									chosen.filter((v) => v !== option.value)
								:	[...chosen, option.value],
							)
						}
						className="min-h-9 cursor-pointer rounded-control px-2.5 text-body data-selected:bg-transparent data-[selected=true]:bg-sunk [&>svg]:hidden"
					>
						<span
							aria-hidden="true"
							className={cn(
								"grid size-4 shrink-0 place-items-center rounded-lg border transition-colors duration-150",
								checked ?
									"border-ink bg-ink text-board"
								:	"border-line-strong bg-board",
							)}
						>
							{checked && <Check className="size-3" strokeWidth={3} />}
						</span>
						<span className="grid min-w-0">
							<span className="truncate">{option.label}</span>
							{option.sub && (
								<span className="truncate text-meta text-ink-3">{option.sub}</span>
							)}
						</span>
					</CommandItem>
				);
			})}
		</SearchField>
	);
};

export { MultiSelect };
