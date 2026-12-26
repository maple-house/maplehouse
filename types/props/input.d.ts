import type { ComponentProps, ReactNode, RefCallback } from "react";
import type { VariantProps } from "class-variance-authority";
import type { Control, ControllerRenderProps, FieldPath, FieldValues } from "react-hook-form";
import type { Input as ShadcnInput } from "@/components/ui/input";
import type { Textarea as ShadcnTextarea } from "@/components/ui/textarea";
import type { InputGroup as ShadcnInputGroup } from "@/components/ui/input-group";
import type {
	InputGroupInput,
	inputVariants,
	textareaVariants,
	inputGroupVariants,
} from "@/components/inputs/CustomInput";
import type { PasswordRule } from "@/lib/helpers/password-rules";
import type { SelectTrigger } from "@/components/ui/select";
import type { Checkbox as ShadcnCheckbox } from "@/components/ui/checkbox";
import type { RadioGroup as ShadcnRadioGroup } from "@/components/ui/radio-group";
import type { Switch as ShadcnSwitch } from "@/components/ui/switch";
import type { switchVariants } from "@/components/inputs/CustomSwitch";
import type { segmentedVariants } from "@/components/inputs/SegmentedControl";

declare global {
	type InputProps = Omit<ComponentProps<typeof ShadcnInput>, "size"> &
		VariantProps<typeof inputVariants>;

	type TextareaProps = ComponentProps<typeof ShadcnTextarea> &
		VariantProps<typeof textareaVariants>;

	type InputGroupProps = ComponentProps<typeof ShadcnInputGroup> &
		VariantProps<typeof inputGroupVariants>;

	type PasswordInputProps = Omit<ComponentProps<typeof InputGroupInput>, "type"> &
		Pick<InputGroupProps, "size" | "tone">;

	type PasswordStrengthInputProps = PasswordInputProps & {
		rules?: PasswordRule[];
		rulesTitle?: string;
	};

	type DecimalInputProps = Omit<
		ComponentProps<typeof InputGroupInput>,
		"type" | "value" | "defaultValue" | "onChange"
	> &
		Pick<InputGroupProps, "size" | "tone"> & {
			value?: number | null;
			onChange?: (hundredths: number | null) => void;
			symbol?: string;
			unit?: string;
		};

	type QuantityStepperProps = Omit<DecimalInputProps, "onChange" | "unit" | "size" | "symbol"> & {
		onChange?: (quantity: number | null) => void;
	};

	type MobileInputProps = Omit<DecimalInputProps, "value" | "onChange" | "symbol" | "unit"> & {
		value?: string | null;
		onChange?: (mobile: string) => void;
	};

	type CodeInputProps = Omit<
		ComponentProps<"input">,
		"type" | "value" | "defaultValue" | "onChange" | "onPaste" | "onSelect"
	> & {
		value: string;
		onChange: (code: string) => void;
		onComplete?: (code: string) => void;
		status?: "idle" | "error" | "success";
		mask?: boolean;
	};

	type OtpInputProps = Omit<CodeInputProps, "mask"> & {
		onResend: () => void;
		resendAfter?: number;
	};

	type PinInputProps = Omit<CodeInputProps, "mask"> & {
		triesLeft?: number;
	};

	type SelectProps = Omit<
		ComponentProps<typeof SelectTrigger>,
		"value" | "defaultValue" | "onChange" | "size" | "children"
	> &
		Pick<InputProps, "size" | "tone"> & {
			options: { value: string; label: string }[];
			value?: string | null;
			onChange?: (value: string) => void;
			placeholder?: string;
		};

	type SearchOption = { value: string; label: string; sub?: string };

	type SearchSelectProps = Omit<
		ComponentProps<typeof InputGroupInput>,
		"type" | "value" | "defaultValue" | "onChange" | "children"
	> &
		Pick<InputProps, "size" | "tone"> & {
			options?: SearchOption[];
			onSearch?: (text: string) => Promise<SearchOption[]>;
			value?: string | null;
			onChange?: (value: string) => void;
			placeholder?: string;
			searchPlaceholder?: string;
		};

	type MultiSelectProps = Omit<
		SearchSelectProps,
		"options" | "onSearch" | "value" | "onChange"
	> & {
		options: SearchOption[];
		value?: string[] | null;
		onChange?: (value: string[]) => void;
	};

	type SearchFieldProps = Omit<
		SearchSelectProps,
		"options" | "onSearch" | "value" | "onChange"
	> & {
		open: boolean;
		onOpenChange: (open: boolean) => void;
		query: string;
		onQueryChange: (query: string) => void;
		display: string;
		highlight?: string;
		message: string;
		multiple?: boolean;
		listClassName?: string;
		children: ReactNode;
	};

	type CheckboxProps = Omit<
		ComponentProps<typeof ShadcnCheckbox>,
		"value" | "checked" | "defaultValue" | "onCheckedChange" | "onChange" | "children"
	> & {
		value?: boolean | "indeterminate" | null;
		onChange?: (checked: boolean) => void;
		label?: ReactNode;
		tone?: "default" | "bad";
	};

	type RadioGroupProps = Omit<
		ComponentProps<typeof ShadcnRadioGroup>,
		"value" | "defaultValue" | "onValueChange" | "onChange" | "children"
	> & {
		options: (SearchOption & { disabled?: boolean })[];
		value?: string | null;
		onChange?: (value: string) => void;
		cards?: boolean;
		tone?: "default" | "bad";
	};

	type SwitchProps = Omit<
		ComponentProps<typeof ShadcnSwitch>,
		| "value"
		| "checked"
		| "defaultChecked"
		| "onCheckedChange"
		| "onChange"
		| "children"
		| "size"
	> &
		VariantProps<typeof switchVariants> & {
			value?: boolean | null;
			onChange?: (on: boolean) => void;
			label?: ReactNode;
			sub?: string;
			tone?: "default" | "bad";
		};

	type DayRange = { from: string; to: string };

	// Days are "yyyy-mm-dd". min and max also take "today" (India time)
	type DateInputProps = Pick<
		ComponentProps<"button">,
		"id" | "name" | "disabled" | "className" | "aria-label" | "aria-describedby"
	> &
		Pick<InputProps, "size" | "tone"> & {
			ref?: RefCallback<HTMLElement>;
			onBlur?: () => void;
			placeholder?: string;
			min?: string;
			max?: string;
		};

	type DatePickerProps = DateInputProps & {
		variant?: "default" | "dropdown" | "input";
		value?: string | null;
		onChange?: (day: string) => void;
	};

	type DateRangePickerProps = DateInputProps & {
		variant?: "default" | "dropdown";
		value?: DayRange | null;
		onChange?: (range: DayRange) => void;
	};

	type DateFieldProps = Omit<DateInputProps, "min" | "max"> & {
		open: boolean;
		onOpenChange: (open: boolean) => void;
		text: string;
		children: ReactNode;
	};

	type TypedDateFieldProps = Omit<DatePickerProps, "variant"> & {
		open: boolean;
		onOpenChange: (open: boolean) => void;
		children: ReactNode;
	};

	type DayGridProps = {
		from?: string;
		to?: string;
		min?: string;
		max?: string;
		dropdown?: boolean;
		onPick: (day: string) => void;
	};

	// Months are "yyyy-mm". min and max also take "today" (this month in India)
	type MonthPickerProps = DateInputProps & {
		value?: string | null;
		onChange?: (month: string) => void;
	};

	type MonthGridProps = Pick<MonthPickerProps, "value" | "min" | "max"> & {
		onPick: (month: string) => void;
	};

	type FileUploadProps = {
		id?: string;
		name?: string;
		ref?: RefCallback<HTMLElement>;
		/** Ids of the finished files. A list even when only one file is allowed. */
		value?: string[] | null;
		onChange?: (ids: string[]) => void;
		onBlur?: () => void;
		/** Sends one file and returns its id. Report progress from 0 to 100, stop on `signal`. */
		onUpload: (
			file: File,
			options: { onProgress: (percent: number) => void; signal: AbortSignal },
		) => Promise<string>;
		/** True while files are still going up. Use it to block Save. */
		onBusyChange?: (busy: boolean) => void;
		accept: Record<string, string[]>;
		maxMb: number;
		maxFiles?: number;
		tone?: "default" | "bad";
		disabled?: boolean;
		className?: string;
		"aria-describedby"?: string;
	};

	type UploadRow = {
		key: number;
		file: File;
		preview?: string;
		status: "uploading" | "done" | "failed" | "rejected";
		progress: number;
		message?: string;
		id?: string;
	};

	type FileRowProps = {
		name: string;
		size?: string;
		row?: UploadRow;
		disabled?: boolean;
		onRetry?: () => void;
		onRemove: () => void;
	};

	type SegmentedControlProps = VariantProps<typeof segmentedVariants> & {
		options: {
			value: string;
			label: string;
			icon?: ReactNode;
			count?: number;
			disabled?: boolean;
		}[];
		value: string;
		onChange: (value: string) => void;
		"aria-label": string;
		iconsOnly?: boolean;
		className?: string;
		children?: ReactNode;
	};

	type FieldSlot<T extends FieldValues, N extends FieldPath<T>> = ControllerRenderProps<T, N> & {
		id: string;
		tone: "default" | "bad";
		"aria-describedby"?: string;
	};

	type FormFieldProps<T extends FieldValues, N extends FieldPath<T>> = {
		control: Control<T>;
		name: N;
		label: string;
		hint?: string;
		className?: string;
		children: (field: FieldSlot<T, N>) => ReactNode;
	};
}

export {};
