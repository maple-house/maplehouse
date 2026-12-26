"use client";

import { toast } from "sonner";
import { inkIcon } from "@/components/toast/Toaster";
import { Button } from "@/components/bottons/CustomButtons";

const looks = [
	{ title: "Plain · colour on the icon", look: {} },
	{ title: "Plain · icon in ink", look: inkIcon },
	{ title: "Tint · coloured border and background", look: { richColors: true } },
];

const save = () => new Promise<void>((resolve) => setTimeout(resolve, 1500));

const ToastExamples = () => {
	return looks.map(({ title, look }) => (
		<section key={title} className="grid gap-4 rounded-panel bg-board p-5 shadow-card">
			<h2 className="text-h3">{title}</h2>
			<div className="flex flex-wrap gap-2">
				<Button
					variant="secondary"
					onClick={() =>
						toast.success("Saved", {
							...look,
							description: "The customer's details are up to date.",
						})
					}
				>
					Success
				</Button>
				<Button
					variant="secondary"
					onClick={() =>
						toast.error("Upload failed", {
							...look,
							description: "The file is over 10 MB.",
						})
					}
				>
					Error
				</Button>
				<Button
					variant="secondary"
					onClick={() =>
						toast.warning("Proforma expires soon", {
							...look,
							description: "Valid until 8:00 PM · 9 minutes left",
						})
					}
				>
					Warning
				</Button>
				<Button variant="secondary" onClick={() => toast.info("Price sheet changed", look)}>
					Info
				</Button>
				<Button
					variant="secondary"
					onClick={() =>
						toast.promise(save, {
							...look,
							loading: "Sending",
							success: "Sent",
							error: "Could not send",
						})
					}
				>
					Promise
				</Button>
				<Button
					variant="secondary"
					onClick={() =>
						toast.success("Item removed", {
							...look,
							duration: 8000,
							action: {
								label: "Undo",
								onClick: () => toast.success("Item restored", look),
							},
						})
					}
				>
					Undo
				</Button>
			</div>
		</section>
	));
};

export default ToastExamples;
