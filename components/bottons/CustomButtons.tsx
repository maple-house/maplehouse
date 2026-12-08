import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Button as ShadcnButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Maple House looks. Add a variant or size = add one line. */
const buttonVariants = cva(
	"cursor-pointer rounded-control font-semibold duration-150 ease-out aria-busy:cursor-progress",
	{
		variants: {
			variant: {
				primary: "bg-lagoon text-on-lagoon hover:bg-lagoon-hover",
				secondary: "border-line-strong bg-board text-ink hover:bg-sunk",
				ghost: "bg-transparent text-ink-2 hover:bg-sunk hover:text-ink",
				save: "bg-ok text-board hover:bg-ok/90",
				info: "bg-info-soft text-info hover:bg-info/20",
				warn: "border-line-strong bg-board text-warn hover:bg-warn-soft",
				delete: "border-line-strong bg-board text-bad hover:bg-bad-soft",
				destructive: "bg-bad text-board hover:bg-bad/90",
				link: "bg-transparent text-lagoon-ink underline-offset-4 hover:underline",
			},
			size: {
				sm: "h-8 gap-1.5 px-3 text-meta",
				md: "h-9 gap-2 px-3.5 text-body",
				lg: "h-11 gap-2 px-5 text-[0.9375rem]",
				"icon-sm": "size-8",
				icon: "size-9",
				"icon-lg": "size-11 [&_svg:not([class*='size-'])]:size-[18px]",
			},
			fullWidth: {
				true: "w-full",
			},
		},
		compoundVariants: [
			// a link sits inline in text, so it drops the button's height and padding
			{ variant: "link", className: "h-auto px-0" },
		],
		defaultVariants: {
			variant: "primary",
			size: "md",
		},
	},
);

type ButtonProps = Omit<React.ComponentProps<typeof ShadcnButton>, "variant" | "size"> &
	VariantProps<typeof buttonVariants> & {
		loading?: boolean;
	};

function Button({
	variant,
	size,
	fullWidth,
	loading = false,
	disabled,
	asChild,
	className,
	children,
	...props
}: ButtonProps) {
	return (
		<ShadcnButton
			variant={null}
			size={null}
			asChild={asChild}
			type={asChild ? undefined : "button"}
			disabled={disabled || loading}
			aria-busy={loading || undefined}
			className={cn(buttonVariants({ variant, size, fullWidth }), className)}
			{...props}
		>
			{asChild ?
				children
			:	<>
					{loading && <Loader2 className="animate-spin" aria-hidden="true" />}
					{children}
				</>
			}
		</ShadcnButton>
	);
}

export { Button, buttonVariants, type ButtonProps };
