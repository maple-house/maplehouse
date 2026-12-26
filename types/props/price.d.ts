declare global {
	type PriceProps = {
		paise: bigint | number;
		unit?: string;
		showPaise?: boolean;
		className?: string;
	};
}

export {};
