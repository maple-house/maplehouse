"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/buttons/CustomButtons";
import { PinInput } from "@/components/inputs/CodeInput";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useReturnFocus } from "@/hooks/useReturnFocus";

const START = { pin: "", status: "idle", busy: false, failed: false } as const;

type State = {
	pin: string;
	status: "idle" | "error" | "success";
	busy: boolean;
	failed: boolean;
	triesLeft?: number;
};

const PinGate = ({
	open,
	onOpenChange,
	title = "Enter your PIN",
	description,
	onVerify,
	onUnlock,
	onForgot,
}: PinGateProps) => {
	const returnFocus = useReturnFocus();
	const [state, setState] = useState<State>(START);
	const { pin, status, busy, failed, triesLeft } = state;
	const locked = triesLeft === 0;
	const set = (next: Partial<State>) => setState((now) => ({ ...now, ...next }));

	const close = () => {
		setState(START);
		onOpenChange(false);
	};

	const verify = async (code: string) => {
		set({ busy: true, failed: false });
		try {
			const result = await onVerify(code);
			if (!result.ok) {
				set({ busy: false, status: "error", triesLeft: result.triesLeft });
				return;
			}
		} catch {
			set({ busy: false, pin: "", failed: true });
			return;
		}
		set({ status: "success", triesLeft: undefined });
		// Long enough to see the tick
		setTimeout(() => {
			close();
			onUnlock();
		}, 600);
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next && !busy) close();
			}}
		>
			<DialogContent
				{...returnFocus}
				className="justify-items-center gap-2 rounded-screen text-center p-6 shadow-2 ring-line max-w-[min(24rem,calc(100%-2rem))] sm:max-w-sm"
			>
				<span className="mb-2 grid size-10 place-items-center rounded-chip bg-lagoon-soft text-lagoon-ink">
					<Lock aria-hidden="true" className="size-5" />
				</span>
				<DialogTitle className="text-h3 font-semibold">{title}</DialogTitle>
				<DialogDescription className="text-body text-ink-2">
					{locked ? "Your PIN is locked. Use Forgot PIN to set a new one." : description}
				</DialogDescription>
				<div className="mt-4 w-full">
					<PinInput
						value={pin}
						status={status}
						triesLeft={triesLeft}
						disabled={locked}
						className="mx-auto"
						readOnly={busy}
						onChange={(next) =>
							set(next ? { pin: next, status: "idle" } : { pin: next })
						}
						onComplete={verify}
					/>
				</div>
				{failed && (
					<p role="alert" className="text-body text-bad">
						We couldn’t check your PIN. Try again.
					</p>
				)}
				<Button
					variant="link"
					disabled={busy}
					onClick={() => {
						close();
						onForgot();
					}}
					className="max-tablet:h-11"
				>
					Forgot PIN
				</Button>
			</DialogContent>
		</Dialog>
	);
};

export default PinGate;
