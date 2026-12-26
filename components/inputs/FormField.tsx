"use client";

import * as React from "react";
import { Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

const FormField = <T extends FieldValues, N extends FieldPath<T>>({
	control,
	name,
	label,
	hint,
	className,
	children,
}: FormFieldProps<T, N>) => {
	const id = React.useId();
	const lineId = `${id}-line`;

	return (
		<Controller
			control={control}
			name={name}
			render={({ field, fieldState }) => {
				const bad = fieldState.invalid;
				return (
					<Field className={className}>
						<FieldLabel id={`${id}-label`} htmlFor={id}>
							{label}
						</FieldLabel>
						{children({
							...field,
							id,
							tone: bad ? "bad" : "default",
							"aria-describedby": bad || hint ? lineId : undefined,
						})}
						{bad ?
							<FieldError
								id={lineId}
								className="text-meta"
								errors={[fieldState.error]}
							/>
						:	hint && (
								<FieldDescription id={lineId} className="text-meta">
									{hint}
								</FieldDescription>
							)
						}
					</Field>
				);
			}}
		/>
	);
};

export { FormField };
