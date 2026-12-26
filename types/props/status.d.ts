import { STATUSES } from "@/constants/STATUSES";

type Statuses = typeof STATUSES;

declare global {
	type StatusLook = {
		label: string;
		tone: "ok" | "warn" | "bad" | "info" | "mute" | "spent";
	};

	type StatusProps = {
		[K in keyof Statuses]: { of: K; value: keyof Statuses[K] };
	}[keyof Statuses] & { variant?: "pill" | "plain"; className?: string };
}

export {};
