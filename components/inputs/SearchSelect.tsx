"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { CommandItem } from "@/components/ui/command";
import { matches, SearchField } from "@/components/inputs/helpers/SearchField";

const SearchSelect = ({
	options = [],
	onSearch,
	value,
	onChange,
	placeholder = "Select",
	searchPlaceholder = "Search",
	...props
}: SearchSelectProps) => {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [picked, setPicked] = useState<SearchOption>();
	const [found, setFound] = useState<{
		text: string;
		options: SearchOption[];
		failed?: boolean;
	}>();

	const text = query.trim();
	const remote = !!onSearch;
	const search = useEffectEvent(async (wanted: string) => (await onSearch?.(wanted)) ?? []);

	useEffect(() => {
		if (!open || !remote) return;
		let stale = false;
		const timer = setTimeout(
			async () => {
				const result = await search(text).then(
					(options) => ({ text, options }),
					() => ({ text, options: [], failed: true }),
				);
				if (!stale) setFound(result);
			},
			text ? 250 : 0,
		);
		return () => {
			stale = true;
			clearTimeout(timer);
		};
	}, [open, remote, text]);

	const loading = remote && found?.text !== text;
	const list =
		loading ? []
		: remote ? (found?.options ?? [])
		: options.filter((option) => matches(option, text));
	const message =
		loading ? "Searching…"
		: remote && found?.failed ? "Search failed. Close this and try again."
		: list.length === 0 ? "No results"
		: "";

	const selected = [picked, ...options].find((option) => option && option.value === value);

	return (
		<SearchField
			open={open}
			onOpenChange={setOpen}
			query={query}
			onQueryChange={setQuery}
			display={value ? (selected?.label ?? value) : ""}
			highlight={value ?? ""}
			message={message}
			listClassName={remote ? "h-64" : undefined}
			placeholder={placeholder}
			searchPlaceholder={searchPlaceholder}
			{...props}
		>
			{list.map((option) => (
				<CommandItem
					key={option.value}
					value={option.value}
					data-checked={option.value === value}
					onSelect={() => {
						setPicked(option);
						onChange?.(option.value);
						setQuery("");
						setOpen(false);
					}}
					className="min-h-9 cursor-pointer rounded-control px-2.5 text-body data-selected:bg-transparent data-[selected=true]:bg-sunk"
				>
					<span className="grid min-w-0">
						<span className="truncate">{option.label}</span>
						{option.sub && (
							<span className="truncate text-meta text-ink-3">{option.sub}</span>
						)}
					</span>
				</CommandItem>
			))}
		</SearchField>
	);
};

export { SearchSelect };
