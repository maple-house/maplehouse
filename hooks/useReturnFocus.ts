import { useRef } from "react";

// Radix only gives the focus back to its own trigger. Spread this on the content of a dialog that has none
export const useReturnFocus = () => {
	const from = useRef<Element | null>(null);

	return {
		onOpenAutoFocus: () => {
			from.current = document.activeElement;
		},
		onCloseAutoFocus: (event: Event) => {
			event.preventDefault();
			if (from.current instanceof HTMLElement) from.current.focus();
		},
	};
};
