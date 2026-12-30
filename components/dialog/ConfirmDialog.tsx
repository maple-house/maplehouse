"use client";

import { useState } from "react";
import { Button } from "@/components/buttons/CustomButtons";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";

const ConfirmDialog = ({
	trigger,
	title,
	description,
	confirmLabel,
	cancelLabel = "Cancel",
	danger,
	onConfirm,
}: ConfirmDialogProps) => {
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);

	const confirm = async () => {
		setBusy(true);
		setFailed(false);
		try {
			await onConfirm();
			setOpen(false);
		} catch {
			setFailed(true);
		}
		setBusy(false);
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (busy) return;
				setOpen(next);
				setFailed(false);
			}}
		>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent
				role="alertdialog"
				showCloseButton={false}
				className="gap-2 rounded-screen p-6 shadow-2 ring-line sm:max-w-md"
			>
				<DialogTitle className="text-h3 font-semibold">{title}</DialogTitle>
				<DialogDescription className="text-body text-ink-2">
					{description}
				</DialogDescription>
				{failed && (
					<p role="alert" className="text-body text-bad">
						That didn’t work. Try again.
					</p>
				)}
				<div className="mt-4 flex justify-end gap-2">
					{/* First, so it has the focus when the dialog opens */}
					<DialogClose asChild>
						<Button variant="ghost" disabled={busy} className="max-tablet:h-11">
							{cancelLabel}
						</Button>
					</DialogClose>
					<Button
						variant={danger ? "destructive" : "primary"}
						loading={busy}
						onClick={confirm}
						className="max-tablet:h-11"
					>
						{confirmLabel}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
};

export default ConfirmDialog;
