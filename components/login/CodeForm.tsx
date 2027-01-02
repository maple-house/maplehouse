"use client";

import { resendCode, submitCode } from "@/actions/auth.action";
import { useSignOut } from "@/hooks/useSignOut";
import { redirect, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "../buttons/CustomButtons";
import LoginCard from "./helpers/LoginCard";
import { CODE, SUPPORT_EMAIL } from "@/constants/AUTH";
import { OtpInput, SUCCESS_MS } from "../inputs/CodeInput";

// The shortest time a code is shown as being checked, so the answer does not flash past
const CHECK_MS = 500;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const START = { code: "", status: "idle", busy: false, message: "" } as const;

type State = {
	code: string;
	status: "idle" | "error" | "success";
	busy: boolean;
	message: string;
	left: number;
	sends: number;
	leaving?: boolean;
	lockedUntil?: string;
};

const NO_REPLY = "Could not reach the server. Try again.";

const CodeForm = ({ email, triesLeft, startPage }: CodeFormProps) => {
	const router = useRouter();
	const signOut = useSignOut();
	const [state, setState] = useState<State>({ ...START, left: triesLeft, sends: 0 });
	const { code, status, busy, message, left, sends, leaving, lockedUntil } = state;
	const set = (next: Partial<State>) => setState((now) => ({ ...now, ...next }));

	// Already logged in. While busy, verify() below opens the page when the animation ends
	if (startPage && !busy) redirect(startPage);

	const failed = (result: ActionFailure | null, next: Partial<State>) => {
		set({ busy: false, message: result?.message ?? NO_REPLY, ...next });
		// The page then shows the first step again
		if (result?.code === "signed_out") router.refresh();
	};

	const verify = async () => {
		set({ busy: true, message: "" });
		const [result] = await Promise.all([
			submitCode({ code }).catch(() => null),
			wait(CHECK_MS),
		]);
		if (!result?.ok)
			return failed(result, {
				status: "error",
				left:
					result?.code === "wrong_code" ? left - 1
					: result?.code === "code_ended" ? 0
					: left,
			});
		if (result.data.lockedUntil) return set({ lockedUntil: result.data.lockedUntil });

		const next = result.data.startPage!;
		set({ status: "success" });
		// Loads the page while the animation plays
		router.prefetch(next, { kind: "navigation" });
		await wait(SUCCESS_MS);
		router.replace(next);
	};

	const resend = async () => {
		const result = await resendCode().catch(() => null);
		if (!result?.ok) return failed(result, { status: "idle" });
		setState({ ...START, left: CODE.TRIES, sends: sends + 1 });
		toast.success("New code sent");
	};

	const startAgain = (
		<Button
			variant="secondary"
			size="lg"
			fullWidth
			loading={leaving}
			disabled={busy && !lockedUntil}
			onClick={async () => {
				set({ leaving: true });
				await signOut();
				set({ leaving: false });
			}}
		>
			Use another account
		</Button>
	);

	if (lockedUntil)
		return (
			<LoginCard
				key="locked"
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
			<form
				onSubmit={(e) => {
					e.preventDefault();
					verify();
				}}
			>
				<OtpInput
					// A new code starts with an empty, focused field and a new countdown
					key={sends}
					autoFocus
					value={code}
					status={status}
					readOnly={busy}
					disabled={left === 0}
					triesLeft={left}
					resendAfter={CODE.RESEND_SECONDS}
					onChange={(next) => set(next ? { code: next, status: "idle" } : { code: next })}
					onResend={resend}
				/>
				<p role="alert" className="mb-4 min-h-10.5 text-body text-bad">
					{message && (
						<span
							key={`${message}${left}`}
							className="block animate-in duration-200 ease-out fade-in slide-in-from-top-1"
						>
							{message}
						</span>
					)}
				</p>
				<Button
					type="submit"
					size="lg"
					fullWidth
					className="mb-3"
					loading={busy && status === "idle"}
					// A rejected code stays in the field for a moment: sending it again would waste a try
					disabled={code.length < 6 || status !== "idle"}
					// Keeps the cursor in the code field, ready for another try
					onMouseDown={(e) => e.preventDefault()}
				>
					{status === "success" ? "Logged in" : "Log in"}
				</Button>
			</form>
			{startAgain}
		</LoginCard>
	);
};

export default CodeForm;
