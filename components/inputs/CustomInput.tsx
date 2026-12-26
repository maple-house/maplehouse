import * as React from "react";
import { cva } from "class-variance-authority";
import { Input as ShadcnInput } from "@/components/ui/input";
import { Textarea as ShadcnTextarea } from "@/components/ui/textarea";
import {
	InputGroup as ShadcnInputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	InputGroupText,
	InputGroupTextarea,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

const tones = {
	default: "",
	warn: "border-warn focus-within:border-warn!",
	bad: "border-bad focus-within:border-bad!",
};

const inputVariants = cva("bg-board ring-0! focus-within:border-info! dark:bg-board", {
	variants: {
		size: { sm: "h-8 px-2.5", md: "h-9 px-3", lg: "h-11 px-3.5" },
		tone: tones,
	},
	defaultVariants: { size: "md", tone: "default" },
});

const textareaVariants = cva(
	"min-h-24 bg-board px-3 py-2 ring-0! focus-within:border-info! dark:bg-board",
	{
		variants: { tone: tones },
		defaultVariants: { tone: "default" },
	},
);

const inputGroupVariants = cva("bg-board ring-0! focus-within:border-info! dark:bg-board", {
	variants: {
		size: { sm: "h-8", md: "h-9", lg: "h-11" },
		tone: tones,
	},
	defaultVariants: { size: "md", tone: "default" },
});

const Input = ({ size, tone, className, ...props }: InputProps) => {
	return (
		<ShadcnInput
			aria-invalid={tone === "bad" || undefined}
			className={cn(inputVariants({ size, tone }), className)}
			{...props}
		/>
	);
};

const Textarea = ({ tone, className, ...props }: TextareaProps) => {
	const { id, value, maxLength } = props;

	if (maxLength && typeof value === "string") {
		const countId = id && `${id}-count`;

		return (
			<InputGroup tone={tone} className={className}>
				<InputGroupTextarea
					aria-invalid={tone === "bad" || undefined}
					className="min-h-20 px-3"
					{...props}
					aria-describedby={cn(props["aria-describedby"], countId) || undefined}
				/>
				<InputGroupAddon align="block-end" className="justify-end text-meta tabular-nums">
					<span id={countId} className={cn(value.length >= maxLength && "text-warn")}>
						{value.length} / {maxLength}
					</span>
				</InputGroupAddon>
			</InputGroup>
		);
	}

	return (
		<ShadcnTextarea
			aria-invalid={tone === "bad" || undefined}
			className={cn(textareaVariants({ tone }), className)}
			{...props}
		/>
	);
};

const InputGroup = ({ size, tone, className, ...props }: InputGroupProps) => {
	return (
		<ShadcnInputGroup
			className={cn(inputGroupVariants({ size, tone }), className)}
			{...props}
		/>
	);
};

export {
	inputVariants,
	Input,
	Textarea,
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	InputGroupText,
	InputGroupTextarea,
	textareaVariants,
	inputGroupVariants,
};
