"use client";

import { Check, Copy, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./CustomButtons";
import IconTooltip from "../tooltip/IconTooltip";

const looks = {
	idle: { icon: <Copy aria-hidden="true" />, message: "" },
	copied: { icon: <Check aria-hidden="true" className="text-ok" />, message: "Copied" },
	failed: { icon: <X aria-hidden="true" className="text-bad" />, message: "Could not copy" },
};

const CopyButton = ({ text, label, className }: CopyButtonProps) => {
	const [state, setState] = useState<keyof typeof looks>("idle");

	useEffect(() => {
		if (state === "idle") return;
		const timer = setTimeout(() => setState("idle"), 2000);
		return () => clearTimeout(timer);
	}, [state]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(text);
			setState("copied");
		} catch {
			setState("failed");
		}
	};

	return (
		<>
			<IconTooltip label={looks[state].message || label}>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={label}
					onClick={copy}
					className={className}
				>
					{looks[state].icon}
				</Button>
			</IconTooltip>
			<span role="status" className="sr-only">
				{looks[state].message}
			</span>
		</>
	);
};

export default CopyButton;
