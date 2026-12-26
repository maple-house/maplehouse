import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/bottons/CustomButtons";

const ImageControls = ({ index, count, onStep }: ImageControlsProps) => {
	const arrow = (label: string, by: number, icon: React.ReactNode) => {
		const end = index + by < 0 || index + by >= count;
		return (
			<Button
				variant="secondary"
				size="icon"
				aria-label={label}
				// Not `disabled`, which would drop the focus and stop the arrow keys
				aria-disabled={end || undefined}
				onClick={() => onStep(by)}
				className="rounded-full aria-disabled:cursor-default aria-disabled:opacity-40 max-tablet:size-11"
			>
				{icon}
			</Button>
		);
	};

	return (
		<div className="flex items-center justify-center gap-3">
			{arrow("Previous image", -1, <ChevronLeft aria-hidden="true" />)}
			<p role="status" className="min-w-10 text-center text-meta text-ink-2 tabular-nums">
				{index + 1}/{count}
			</p>
			{arrow("Next image", 1, <ChevronRight aria-hidden="true" />)}
		</div>
	);
};

export default ImageControls;
