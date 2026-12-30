"use client";

import { useRef } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useTheme } from "next-themes";
import { signInSchema } from "@/lib/schemas/auth.schema";
import type { z } from "zod";
import { signIn } from "@/actions/auth.action";
import LoginCard from "./helpers/LoginCard";
import AutoForm from "../form/AutoForm";
import { SUPPORT_EMAIL } from "@/constants/AUTH";

const LoginForm = () => {
	const captcha = useRef<TurnstileInstance>(null);
	const { resolvedTheme } = useTheme();

	const submit = async (values: z.input<typeof signInSchema>) => {
		const token = await captcha.current?.getResponsePromise().catch(() => null);
		const result = await signIn({ ...values, captcha: token ?? "" });
		// Each captcha answer works once
		if (!result.ok) captcha.current?.reset();
		return result;
	};

	return (
		<LoginCard title="Log in" description="We email you a code to finish.">
			<AutoForm
				schema={signInSchema}
				defaultValues={{ email: "", password: "" }}
				fields={[
					{
						name: "email",
						type: "email",
						label: "Email",
						placeholder: "name@studio.com",
						autoComplete: "username",
					},
					{
						name: "password",
						type: "password",
						label: "Password",
					},
				]}
				action={submit}
				submitLabel="Log In"
				submitSize="lg"
				successMessage="Code sent"
			/>

			{/* Stays hidden unless Cloudflare needs a click */}
			<Turnstile
				ref={captcha}
				siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
				options={{
					appearance: "interaction-only",
					size: "flexible",
					theme: resolvedTheme === "dark" ? "dark" : "light",
				}}
			/>

			<p className="mt-5 text-meta text-ink-3">
				Forgot your password? Write to{" "}
				<a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
					{SUPPORT_EMAIL}
				</a>
			</p>
		</LoginCard>
	);
};

export default LoginForm;
