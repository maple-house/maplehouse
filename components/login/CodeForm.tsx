"use client";

import { resendCode, submitCode } from "@/actions/auth.action";
import { useSignOut } from "@/hooks/useSignOut";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "../bottons/CustomButtons";
import LoginCard from "./helpers/LoginCard";
import { CODE, SUPPORT_EMAIL } from "@/constants/AUTH";
import { OtpInput } from "../inputs/CodeInput";

const START = { code: "", status: "idle", busy: false, message: "" } as const;

type State = {
	code: string;
	status: "idle" | "error" | "success";
	busy: boolean;
	message: string;
	lockedUntil?: string;
};

const NO_REPLY = "Could not reach the server. Try again.";

const CodeForm = ({ email }: CodeFormProps) => {
	const router = useRouter();
	const signOut = useSignOut();
	const [state, setState] = useState<State>(START);
	const { code, status, busy, message, lockedUntil } = state;
	const set = (next: Partial<State>) => setState((now) => ({ ...now, ...next }));

	const failed = (result: ActionFailure | null, status: State["status"]) => {
		set({ status, busy: false, message: result?.message ?? NO_REPLY });
		// The page then shows the first step again
		if (result?.code === "signed_out") router.refresh();
	};

	const verify = async (typed: string) => {
		set({ busy: true, message: "" });
		const result = await submitCode({ code: typed }).catch(() => null);
		if (!result?.ok) return failed(result, "error");
		if (result.data.lockedUntil) return set({ lockedUntil: result.data.lockedUntil });

		set({ status: "success" });
		router.replace(result.data.startPage!);
	};

	const resend = async () => {
		const result = await resendCode().catch(() => null);
		if (!result?.ok) return failed(result, "idle");
		setState(START);
		toast.success("New code sent");
	};

	const startAgain = (
		<Button
			variant="secondary"
			size="lg"
			fullWidth
			disabled={busy && !lockedUntil}
			onClick={signOut}
		>
			Use another account
		</Button>
	);

	if (lockedUntil)
		return (
			<LoginCard
				title="Login is paused"
				description={`Too many wrong codes. Try again after ${lockedUntil}, or write to ${SUPPORT_EMAIL}`}
			>
				{startAgain}
			</LoginCard>
		);

	return (
		<LoginCard
			title="Check your email"
			description={
				<>
					Enter the 6-digit code we sent to{" "}
					<strong className="block font-semibold wrap-break-word text-ink">
						{email}
					</strong>
				</>
			}
		>
			<OtpInput
				autoFocus
				value={code}
				status={status}
				readOnly={busy}
				resendAfter={CODE.RESEND_SECONDS}
				onChange={(next) => set(next ? { code: next, status: "idle" } : { code: next })}
				onComplete={verify}
				onResend={resend}
			/>
			<p role="alert" className="mb-4 min-h-5 text-body text-bad">
				{message}
			</p>
			{startAgain}
		</LoginCard>
	);
};

export default CodeForm;
