import { useSyncExternalStore } from "react";

const QUERY = "(max-width: 1099.98px)";

const subscribe = (onChange: () => void) => {
	const query = window.matchMedia(QUERY);
	query.addEventListener("change", onChange);
	return () => query.removeEventListener("change", onChange);
};

export const useIsMobile = () =>
	useSyncExternalStore(
		subscribe,
		() => window.matchMedia(QUERY).matches,
		() => false,
	);
