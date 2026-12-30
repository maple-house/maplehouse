import { ReactNode } from "react";

declare global {
	type CodeFormProps = { email: string };

	type SetPasswordFormProps = { email: string; token: string };

	type LoginCardProps = {
		title: string;
		description: ReactNode;
		children?: ReactNode;
	};
}

export {};
