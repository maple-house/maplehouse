"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/bottons/CustomButtons";
import ConfirmDialog from "@/components/dialog/ConfirmDialog";
import FormDialog from "@/components/dialog/FormDialog";
import { Input } from "@/components/inputs/CustomInput";
import { FormField } from "@/components/inputs/FormField";
import { MobileInput } from "@/components/inputs/MobileInput";

const customerSchema = z.object({
	name: z.string().min(1, "Enter the customer's name"),
	mobile: z.string().regex(/^\+91[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
});

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 1500));
const fail = async () => {
	await wait();
	throw new Error("Example failure");
};

const CustomerDialog = ({ label, onSave }: { label: string; onSave: () => Promise<void> }) => {
	const form = useForm<z.infer<typeof customerSchema>>({
		resolver: zodResolver(customerSchema),
		mode: "onTouched",
		defaultValues: { name: "", mobile: "" },
	});

	return (
		<FormDialog
			trigger={<Button variant="secondary">{label}</Button>}
			title="Add customer"
			description="You can add their address later."
			submitLabel="Add customer"
			form={form}
			onSave={onSave}
		>
			<FormField control={form.control} name="name" label="Name">
				{(f) => <Input autoComplete="off" {...f} />}
			</FormField>
			<FormField control={form.control} name="mobile" label="Mobile">
				{(f) => <MobileInput {...f} />}
			</FormField>
		</FormDialog>
	);
};

const DialogExamples = () => {
	return (
		<section className="flex flex-wrap gap-2 rounded-panel bg-board p-5 shadow-card">
			<CustomerDialog label="Form" onSave={wait} />
			<CustomerDialog label="Form · save fails" onSave={fail} />
			<ConfirmDialog
				trigger={<Button variant="delete">Confirm</Button>}
				title="Remove this customer?"
				description="Their past orders stay in your records."
				confirmLabel="Remove customer"
				danger
				onConfirm={wait}
			/>
			<ConfirmDialog
				trigger={<Button variant="delete">Cancel order</Button>}
				title="Cancel order MH-1042?"
				description="All 6 items will be cancelled. This can’t be undone."
				confirmLabel="Cancel order"
				cancelLabel="Keep order"
				danger
				onConfirm={wait}
			/>
		</section>
	);
};

export default DialogExamples;
