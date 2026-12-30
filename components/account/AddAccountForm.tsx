"use client";

import { AccountRole } from "@/constants/DATABASE";
import { useState } from "react";
import AutoForm from "../form/AutoForm";
import { newAccountSchema } from "@/lib/schemas/account.schema";
import { addAccount } from "@/actions/account.action";

const AddAccountForm = ({ role }: { role: AccountRole }) => {
	// A new key empties the form after each invite
	const [round, setRound] = useState(0);

	return (
		<AutoForm
			key={round}
			schema={newAccountSchema.omit({ role: true })}
			defaultValues={{ firstName: "", lastName: "", email: "", mobile: "" }}
			fields={[
				{ name: "firstName", type: "text", label: "First name" },
				{ name: "lastName", type: "text", label: "Last name" },
				{ name: "email", type: "email", label: "Email", placeholder: "name@studio.com" },
				{ name: "mobile", type: "mobile", label: "Mobile", placeholder: "9876543210" },
			]}
			action={(values) => addAccount({ ...values, role })}
			submitLabel="Send invite"
			successMessage="Invite sent"
			onDone={() => setRound(round + 1)}
		/>
	);
};

export default AddAccountForm;
