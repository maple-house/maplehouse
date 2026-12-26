"use client";

import { useState } from "react";
import { useFormState, type FieldValues } from "react-hook-form";
import { Button } from "@/components/bottons/CustomButtons";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";

const FormDialog = <T extends FieldValues>({
	trigger,
	title,
	description,
	submitLabel,
	form,
	onSave,
	children,
}: FormDialogProps<T>) => {
	const [open, setOpen] = useState(false);
	const [failed, setFailed] = useState(false);
	const { isSubmitting, isDirty } = useFormState({ control: form.control });

	const save = form.handleSubmit(async (values) => {
		setFailed(false);
		try {
			await onSave(values);
			setOpen(false);
		} catch {
			setFailed(true);
		}
	});

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (isSubmitting) return;
				if (next) form.reset();
				setOpen(next);
				setFailed(false);
			}}
		>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent
				showCloseButton={false}
				onInteractOutside={(event) => {
					if (isDirty) event.preventDefault();
				}}
				className="max-h-[calc(100dvh-2rem)] gap-2 overflow-y-auto rounded-screen p-6 shadow-2 ring-line sm:max-w-md"
			>
				<DialogTitle className="text-h3 font-semibold">{title}</DialogTitle>
				<DialogDescription className="text-body text-ink-2">
					{description}
				</DialogDescription>
				<form
					noValidate
					onSubmit={(event) => {
						event.stopPropagation();
						void save(event);
					}}
					className="mt-4"
				>
					<FieldGroup>{children}</FieldGroup>
					{failed && (
						<p role="alert" className="mt-4 text-body text-bad">
							That didn’t work. Try again.
						</p>
					)}
					<div className="mt-6 flex justify-end gap-2">
						<DialogClose asChild>
							<Button
								variant="ghost"
								disabled={isSubmitting}
								className="max-tablet:h-11"
							>
								Cancel
							</Button>
						</DialogClose>
						<Button type="submit" loading={isSubmitting} className="max-tablet:h-11">
							{submitLabel}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
};

export default FormDialog;
