declare global {
	type AddressBlockProps = {
		addressLine1?: string | null;
		addressLine2?: string | null;
		city?: string | null;
		state?: string | null;
		postalCode?: string | null;
		country?: string | null;
		className?: string;
	};

	type CopyButtonProps = {
		text: string;
		label: string;
		className?: string;
	};
}

export {};
