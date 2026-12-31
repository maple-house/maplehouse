"use client";

import { ReactNode } from "react";
import { useForm, type FieldPath, type FieldValues } from "react-hook-form";
import { PasswordInput, PasswordStrengthInput } from "../inputs/PasswordInput";
import { Input, Textarea } from "../inputs/CustomInput";
import { MobileInput } from "../inputs/MobileInput";
import { DecimalInput } from "../inputs/DecimalInput";
import { QuantityStepper } from "../inputs/QuantityStepper";
import { DatePicker } from "../inputs/DatePicker";
import { Select } from "../inputs/CustomSelect";
import { SearchSelect } from "../inputs/SearchSelect";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FieldGroup } from "../ui/field";
import { FormField } from "../inputs/FormField";
import { Button } from "../buttons/CustomButtons";

const control = <T extends FieldValues>(
	field: AutoField<T>,
	slot: FieldSlot<T, FieldPath<T>>,
): ReactNode => {
	const props = { ...slot, placeholder: field.placeholder };
	switch (field.type) {
		case "password":
			return <PasswordInput {...props} />;
		case "new_password":
			return <PasswordStrengthInput {...props} />;
		case "textarea":
			return <Textarea {...props} />;
		case "mobile":
			return <MobileInput {...props} />;
		case "money":
			return <DecimalInput symbol="₹" {...props} />;
		case "quantity":
			return <QuantityStepper {...props} />;
		case "date":
			return <DatePicker {...props} />;
		case "select":
			return <Select options={field.options} {...props} />;
		case "search":
			return <SearchSelect options={field.options} {...props} />;
		default:
			return <Input type={field.type} autoComplete={field.autoComplete} {...props} />;
	}
};

const AutoForm = <In extends FieldValues, Data>({
	schema,
	fields,
	defaultValues,
	action,
	submitLabel,
	submitSize,
	successMessage,
	onDone,
	className,
}: AutoFormProps<In, Data>) => {
	const form = useForm<In>({
		resolver: zodResolver(schema, undefined, { raw: true }),
		mode: "onTouched",
		defaultValues,
	});

	const save = form.handleSubmit(async (values) => {
		const result = await action(values).catch(() => null);
		if (!result) {
			toast.error("Could not reach the server. Try again.");
			return;
		}
		if (result.ok) {
			toast.success(successMessage);
			onDone?.(result.data);
			return;
		}

		const marked = fields.filter(({ name }) => result.fields?.[name]);
		marked.forEach(({ name }, i) =>
			form.setError(name, { message: result.fields?.[name] }, { shouldFocus: i === 0 }),
		);
		if (!marked.length) toast.error(result.message);
	});

	return (
		<form method="post" noValidate onSubmit={save} className={className}>
			<FieldGroup>
				{fields.map((field) => (
					<FormField
						key={field.name}
						control={form.control}
						name={field.name}
						label={field.label}
						hint={field.hint}
						className={field.className}
					>
						{(slot) => control(field, slot)}
					</FormField>
				))}
				<Button type="submit" size={submitSize} loading={form.formState.isSubmitting}>
					{submitLabel}
				</Button>
			</FieldGroup>
		</form>
	);
};

export default AutoForm;
