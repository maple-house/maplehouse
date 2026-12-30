"use client";

import { setPasswordSchema } from "@/lib/schemas/auth.schema";
import AutoForm from "../form/AutoForm";
import LoginCard from "./helpers/LoginCard";
import { setPassword } from "@/actions/auth.action";
import { useRouter } from "next/navigation";
import ROUTES from "@/constants/ROUTES";

const SetPasswordForm = ({ email, token }: SetPasswordFormProps) => {
	const router = useRouter();

	return (
		<LoginCard
			title="Set your password"
			description={
				<>
					You will log in with{" "}
					<strong className="block font-semibold wrap-break-word text-ink">
						{email}
					</strong>
				</>
			}
		>
			<AutoForm
				schema={setPasswordSchema}
				defaultValues={{ password: "" }}
				fields={[{ name: "password", type: "new_password", label: "New password" }]}
				action={(values) => setPassword({ ...values, token })}
				submitLabel="Save password"
				submitSize="lg"
				successMessage="Password saved"
				onDone={() => router.replace(ROUTES.LOGIN)}
			/>
		</LoginCard>
	);
};

export default SetPasswordForm;
