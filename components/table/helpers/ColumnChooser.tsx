"use client";

import { Columns3, Pin } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";
import { Checkbox } from "@/components/inputs/CustomCheckbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const ColumnChooser = ({ columns, pins, hidden, onPin, onHide, onReset }: ColumnChooserProps) => {
	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button variant="secondary" className="max-tablet:h-11">
					<Columns3 aria-hidden="true" />
					Columns
				</Button>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				className="w-64 gap-1 rounded-chip p-1.5 shadow-2 ring-line"
			>
				<ul className="max-h-80 overflow-y-auto">
					{columns.map(({ id, header }, i) => {
						const pinned = pins.includes(id);
						const shown = !hidden.includes(id);
						return (
							<li
								key={id}
								className="flex min-h-9 items-center justify-between rounded-control pl-2.5 hover:bg-sunk"
							>
								<Checkbox
									label={header}
									value={shown}
									disabled={i === 0}
									onChange={() => onHide(id)}
									className="flex-1"
								/>
								<button
									type="button"
									aria-label={`Pin ${header} to start`}
									aria-pressed={pinned}
									disabled={!shown}
									onClick={() => onPin(id)}
									className={cn(
										"grid size-9 cursor-pointer place-items-center rounded-control text-ink-3 hover:text-ink disabled:invisible max-tablet:hidden",
										pinned && "text-ink [&_svg]:fill-current",
									)}
								>
									<Pin aria-hidden="true" className="size-4" />
								</button>
							</li>
						);
					})}
				</ul>
				<Button variant="ghost" size="sm" onClick={onReset}>
					Reset columns
				</Button>
			</PopoverContent>
		</Popover>
	);
};

export default ColumnChooser;
