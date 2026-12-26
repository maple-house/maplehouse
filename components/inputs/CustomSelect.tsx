"use client";

import {
	Select as ShadcnSelect,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { inputVariants } from "@/components/inputs/CustomInput";
import { cn } from "@/lib/utils";
import { Select as SelectPrimitive } from "radix-ui";
import { SelectMenu } from "@/components/inputs/helpers/SelectMenu";

const Select = ({
	options,
	value,
	onChange,
	onBlur,
	placeholder = "Select",
	size,
	tone,
	disabled,
	className,
	...props
}: SelectProps) => {
	return (
		<ShadcnSelect
			value={value ?? ""}
			onValueChange={(next) => next && onChange?.(next)}
			disabled={disabled}
		>
			<SelectTrigger
				aria-invalid={tone === "bad" || undefined}
				className={cn(
					inputVariants({ size, tone }),
					"w-full cursor-pointer text-base md:text-sm",
					className,
				)}
				onBlur={(e) => {
					if (e.currentTarget.dataset.state === "closed") onBlur?.(e);
				}}
				{...props}
				data-size={undefined}
			>
				<SelectValue placeholder={placeholder} />
			</SelectTrigger>
			<SelectPrimitive.Portal>
				<SelectPrimitive.Content
					position="popper"
					align="start"
					sideOffset={4}
					className="relative z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] overflow-hidden rounded-chip bg-popover text-popover-foreground shadow-2 ring-1 ring-line"
				>
					<SelectMenu>
						<SelectGroup>
							{options.map((option) => (
								<SelectItem
									key={option.value}
									value={option.value}
									className="min-h-9 cursor-pointer rounded-control pl-2.5 text-body"
								>
									{option.label}
								</SelectItem>
							))}
						</SelectGroup>
					</SelectMenu>
				</SelectPrimitive.Content>
			</SelectPrimitive.Portal>
		</ShadcnSelect>
	);
};

export { Select };
