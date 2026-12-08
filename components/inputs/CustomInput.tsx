import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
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

/** Shared by every field. Add a tone = add one line. */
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

type InputProps = Omit<React.ComponentProps<typeof ShadcnInput>, "size"> &
	VariantProps<typeof inputVariants>;

function Input({ size, tone, className, ...props }: InputProps) {
	return (
		<ShadcnInput
			aria-invalid={tone === "bad" || undefined}
			className={cn(inputVariants({ size, tone }), className)}
			{...props}
		/>
	);
}

type TextareaProps = React.ComponentProps<typeof ShadcnTextarea> &
	VariantProps<typeof textareaVariants>;

function Textarea({ tone, className, ...props }: TextareaProps) {
	return (
		<ShadcnTextarea
			aria-invalid={tone === "bad" || undefined}
			className={cn(textareaVariants({ tone }), className)}
			{...props}
		/>
	);
}

type InputGroupProps = React.ComponentProps<typeof ShadcnInputGroup> &
	VariantProps<typeof inputGroupVariants>;

/** For tone="bad", also put aria-invalid on the InputGroupInput inside, so screen readers hear it. */
function InputGroup({ size, tone, className, ...props }: InputGroupProps) {
	return (
		<ShadcnInputGroup
			className={cn(inputGroupVariants({ size, tone }), className)}
			{...props}
		/>
	);
}

export {
	Input,
	Textarea,
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	InputGroupText,
	InputGroupTextarea,
	type InputProps,
	type TextareaProps,
	type InputGroupProps,
};
