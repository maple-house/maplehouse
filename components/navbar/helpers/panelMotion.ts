// The list and the photo are two layers, so both use this to move as one panel. Closed, it waits hidden behind the bar
export const panelMotion = (open: boolean) =>
	open ?
		"visible translate-y-0 transition-[translate,visibility] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)]"
	:	"invisible -translate-y-full transition-[translate,visibility] duration-300 ease-[cubic-bezier(0.4,0,0.6,1)]";
