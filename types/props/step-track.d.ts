import type { ReactNode } from "react";

declare global {
	type StepTone = "grey" | "ink" | "lagoon" | "ok" | "warn" | "bad" | "info";

	type StepTrackProps = {
		steps: { label: string; detail?: ReactNode; disabled?: boolean }[];
		current: number;
		onStepChange?: (step: number) => void;
		variant?: "bars" | "circles" | "vertical" | "pill";
		doneTone?: StepTone;
		currentTone?: StepTone;
		"aria-label": string;
		className?: string;
	};

	type StepPanelsProps = {
		current: number;
		panels: ReactNode[];
		className?: string;
	};
}

export {};
