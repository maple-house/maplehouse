"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/buttons/CustomButtons";
import ImageControls from "@/components/product-images/helpers/ImageControls";
import ImageStrip from "@/components/product-images/helpers/ImageStrip";
import ImageTrack from "@/components/product-images/helpers/ImageTrack";
import { useImageStep } from "@/components/product-images/helpers/useImageStep";
import { cn } from "@/lib/utils";

const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// The stage, moved and shrunk to sit exactly over the image that was clicked
const over = (stage: HTMLElement, opener: HTMLElement) => {
	const from = opener.getBoundingClientRect();
	const to = stage.getBoundingClientRect();
	const x = from.x + from.width / 2 - (to.x + to.width / 2);
	const y = from.y + from.height / 2 - (to.y + to.height / 2);
	return `translate(${x}px, ${y}px) scale(${from.width / Math.min(to.width, to.height)})`;
};

const Stage = ({ ref, opener, children }: ViewerStageProps) => {
	useLayoutEffect(() => {
		if (!ref.current || !opener || still()) return;
		const grow = ref.current.animate(
			{ transform: [over(ref.current, opener), "none"] },
			{ duration: 350, easing: EASE },
		);
		return () => grow.cancel();
	}, [ref, opener]);

	return (
		<div ref={ref} className="min-h-0 flex-1">
			{children}
		</div>
	);
};

const ImageViewer = ({ images, index, onChange, name, note, onClose }: ImageViewerProps) => {
	// Mounted by a click, so this is the image that was clicked. It gets the focus back
	const [opener] = useState(() => document.activeElement as HTMLElement | null);
	const [closing, setClosing] = useState(false);
	const stageRef = useRef<HTMLDivElement>(null);
	const { step, onKeyDown } = useImageStep({ images, index, onChange });
	const many = images.length > 1;

	const close = () => {
		const stage = stageRef.current;
		if (closing) return;
		if (!stage || !opener || still()) return onClose();
		setClosing(true);
		stage.animate(
			{ transform: ["none", over(stage, opener)], opacity: [1, 1, 0] },
			{ duration: 280, easing: EASE, fill: "forwards" },
		).onfinish = onClose;
	};

	const fade = cn("animate-in transition-opacity duration-250 fade-in", closing && "opacity-0");

	return (
		<Dialog.Root open onOpenChange={close}>
			<Dialog.Portal>
				<Dialog.Overlay className={cn("fixed inset-0 z-50 bg-board", fade)} />
				<Dialog.Content
					aria-describedby={undefined}
					onCloseAutoFocus={(e) => {
						e.preventDefault();
						opener?.focus();
					}}
					onKeyDown={onKeyDown}
					className="fixed inset-0 z-50 flex h-dvh flex-col gap-3 overflow-hidden p-3 text-ink outline-none tablet:p-5"
				>
					<div className={cn("flex items-center gap-3", fade)}>
						<Dialog.Title className="min-w-0 flex-1 truncate text-h3">
							{name}
						</Dialog.Title>
						<p role="status" className="text-meta text-ink-2">
							{note}
						</p>
						<Dialog.Close asChild>
							<Button
								variant="ghost"
								size="icon"
								aria-label="Close"
								className="max-tablet:size-11"
							>
								<X aria-hidden="true" />
							</Button>
						</Dialog.Close>
					</div>
					<Stage ref={stageRef} opener={opener}>
						<ImageTrack
							key={images[0]?.id}
							images={images}
							index={index}
							onChange={onChange}
							sizes="100vw"
							fit="contain"
						/>
					</Stage>
					{/* Keeps its height while the other images load, so the image does not jump */}
					{(many || note) && (
						<div
							className={cn(
								"grid h-31 shrink-0 content-end justify-items-center gap-2",
								fade,
							)}
						>
							{many && (
								<>
									<ImageControls
										index={index}
										count={images.length}
										onStep={step}
									/>
									<ImageStrip images={images} index={index} onChange={onChange} />
								</>
							)}
						</div>
					)}
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default ImageViewer;
