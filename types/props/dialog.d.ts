import type { ReactElement, ReactNode } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

declare global {
	type ConfirmDialogProps = {
		trigger: ReactElement;
		title: string;
		description: string;
		confirmLabel: string;
		cancelLabel?: string;
		danger?: boolean;
		onConfirm: () => Promise<void>;
	};

	type FormDialogProps<T extends FieldValues> = {
		trigger: ReactElement;
		title: string;
		description: string;
		submitLabel: string;
		form: UseFormReturn<T>;
		onSave: (values: T) => Promise<void>;
		children: ReactNode;
	};

	type PinGateProps = {
		open: boolean;
		onOpenChange: (open: boolean) => void;
		title?: string;
		description: string;
		// The server checks the PIN and counts the tries. 0 left means locked
		onVerify: (pin: string) => Promise<{ ok: true } | { ok: false; triesLeft: number }>;
		onUnlock: () => void;
		onForgot: () => void;
	};
}

export {};
