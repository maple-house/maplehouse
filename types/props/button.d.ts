import type { ComponentProps } from "react";
import type { VariantProps } from "class-variance-authority";
import type { Button as ShadcnButton } from "@/components/ui/button";
import type { buttonVariants } from "@/components/bottons/CustomButtons";

declare global {
	type ButtonProps = Omit<ComponentProps<typeof ShadcnButton>, "variant" | "size"> &
		VariantProps<typeof buttonVariants> & {
			loading?: boolean;
		};
}

export {};
