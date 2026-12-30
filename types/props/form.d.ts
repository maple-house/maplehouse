import { DefaultValues, FieldPath, FieldValues } from "react-hook-form";
import type { ZodType } from "zod";

declare global {
	type AutoField<T extends FieldValues> = {
		name: FieldPath<T>;
		label: string;
		hint?: string;
		placeholder?: string;
		className?: string;
	} & (
		| {
				type: "text" | "email";
				autoComplete?: string;
		  }
		| {
				type:
					| "password"
					| "new_password"
					| "textarea"
					| "mobile"
					| "money"
					| "quantity"
					| "date";
		  }
		| { type: "select" | "search"; options: SearchOption[] }
	);

	type AutoFormProps<In extends FieldValues, Data> = {
		schema: ZodType<unknown, In>;
		fields: AutoField<In>[];
		defaultValues: DefaultValues<In>;
		action: (values: In) => Promise<ActionResult<Data>>;
		submitLabel: string;
		submitSize?: ButtonProps["size"];
		successMessage: string;
		onDone?: (data: Data) => void;
		className?: string;
	};
}

export {};
