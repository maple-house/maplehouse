"use client";

// The buttons and arrow keys move one image, and stop at the ends
export const useImageStep = ({ images, index, onChange }: ImageStepProps) => {
	const step = (by: number) => {
		if (images[index + by]) onChange(index + by);
	};

	return {
		step,
		onKeyDown: (e: React.KeyboardEvent) => {
			const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
			if (!by) return;
			e.preventDefault();
			step(by);
		},
	};
};
