"use client";

import { Check, ListFilter } from "lucide-react";
import { Button } from "@/components/buttons/CustomButtons";
import { MultiSelect } from "@/components/inputs/MultiSelect";
import { SegmentedControl } from "@/components/inputs/SegmentedControl";
import RangeFilter from "@/components/table/helpers/RangeFilter";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const FilterBar = ({ filters, value, onChange }: FilterBarProps) => {
	if (filters.length === 0) return null;

	// One filter opens as a plain list. More than one gets a section each
	const [only] = filters;
	const sections = filters.length > 1 || !only.options || only.tabs;
	const count = sections ? Object.keys(value).length : Object.values(value).flat().length;
	const searchable = !sections && only.options.length > 7;

	const set = (id: string, chosen: string[]) => {
		const next = { ...value, [id]: chosen };
		if (chosen.length === 0) delete next[id];
		onChange(next);
	};

	return (
		<>
			<Popover>
				<PopoverTrigger asChild>
					<Button variant="secondary" className="max-tablet:h-11">
						<ListFilter aria-hidden="true" />
						Filters
						{count > 0 && (
							<span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-meta text-board">
								{count}
								<span className="sr-only"> applied</span>
							</span>
						)}
					</Button>
				</PopoverTrigger>
				<PopoverContent
					align="start"
					aria-label="Filters"
					collisionPadding={16}
					onOpenAutoFocus={(e) => {
						if (searchable) return;
						e.preventDefault();
						// Without a search field, the list itself takes the arrow keys
						const box = e.currentTarget as HTMLElement;
						(box.querySelector<HTMLElement>("[cmdk-root]") ?? box).focus();
					}}
					className={cn(
						"max-h-(--radix-popover-content-available-height) gap-0 overflow-hidden rounded-chip p-0 shadow-2 ring-line",
						sections ? "w-96 max-w-[calc(100vw-2rem)]" : "w-72",
					)}
				>
					{sections ?
						<div className="min-h-0 divide-y divide-line overflow-y-auto px-4">
							{filters.map(({ id, label, options, tabs, range }) => {
								const chosen = value[id] ?? [];
								return (
									<section
										key={id}
										aria-label={label}
										className="grid gap-2 py-4"
									>
										<div className="flex h-5 items-center justify-between">
											<h3 className="text-body font-semibold text-ink">
												{label}
											</h3>
											{chosen.length > 0 && (
												<Button
													variant="link"
													size="sm"
													aria-label={`Clear ${label}`}
													onClick={() => set(id, [])}
												>
													Clear
												</Button>
											)}
										</div>
										{range ?
											<RangeFilter
												label={label}
												range={range}
												value={chosen[0] ?? ""}
												onChange={(next) => set(id, next ? [next] : [])}
											/>
										: tabs ?
											<SegmentedControl
												aria-label={label}
												options={[{ value: "", label: "All" }, ...options]}
												value={chosen[0] ?? ""}
												onChange={(next) => set(id, next ? [next] : [])}
												className="w-full max-tablet:h-11 [&_button]:flex-1"
											/>
										:	<MultiSelect
												aria-label={label}
												options={options}
												value={chosen}
												onChange={(next) => set(id, next)}
												placeholder={`Any ${label.toLowerCase()}`}
												searchPlaceholder={`Search ${label.toLowerCase()}`}
											/>
										}
									</section>
								);
							})}
						</div>
					:	<Command className="bg-transparent outline-none">
							{searchable && (
								<CommandInput placeholder={`Search ${only.label.toLowerCase()}`} />
							)}
							<CommandList
								aria-label={only.label}
								aria-multiselectable
								className="max-h-80"
							>
								<CommandEmpty>No results</CommandEmpty>
								<CommandGroup heading={only.label}>
									{only.options.map((option) => {
										const chosen = value[only.id] ?? [];
										const checked = chosen.includes(option.value);
										return (
											<CommandItem
												key={option.value}
												value={`${option.label} ${option.value}`}
												aria-checked={checked}
												onSelect={() =>
													set(
														only.id,
														checked ?
															chosen.filter((v) => v !== option.value)
														:	[...chosen, option.value],
													)
												}
												className="min-h-9 cursor-pointer rounded-control px-2.5 text-body data-selected:bg-transparent data-[selected=true]:bg-sunk max-tablet:min-h-11 [&>svg]:hidden"
											>
												<span
													aria-hidden="true"
													className={cn(
														"grid size-4 shrink-0 place-items-center rounded-sm border",
														checked ?
															"border-ink bg-ink text-board"
														:	"border-line-strong bg-board",
													)}
												>
													{checked && (
														<Check
															className="size-3 text-board!"
															strokeWidth={3}
														/>
													)}
												</span>
												<span className="truncate">{option.label}</span>
											</CommandItem>
										);
									})}
								</CommandGroup>
							</CommandList>
						</Command>
					}
					<div className="shrink-0 border-t border-line p-1.5">
						<Button
							variant="ghost"
							size="sm"
							disabled={count === 0}
							onClick={() => onChange({})}
							className="w-full max-tablet:h-11"
						>
							Clear all filters
						</Button>
					</div>
				</PopoverContent>
			</Popover>
			{count > 0 && (
				<Button variant="ghost" onClick={() => onChange({})} className="max-tablet:h-11">
					Clear filters
				</Button>
			)}
		</>
	);
};

export default FilterBar;
