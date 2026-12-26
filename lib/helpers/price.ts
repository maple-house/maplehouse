export const formatPrice = (paise: bigint | number, showPaise = false) => {
	const digits = showPaise ? 2 : 0;

	return (Number(paise) / 100).toLocaleString("en-IN", {
		style: "currency",
		currency: "INR",
		minimumFractionDigits: digits,
		maximumFractionDigits: digits,
	});
};
