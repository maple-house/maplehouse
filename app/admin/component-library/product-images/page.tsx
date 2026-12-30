import type { Metadata } from "next";
import { cn } from "@/lib/utils";
import { GalleryExample, ThumbExamples } from "./examples";

export const metadata: Metadata = { title: "Product images · Component library" };

const ProductImagesPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-4 tablet:p-8">
			<header>
				<h1 className="text-h2">Product images</h1>
				<p className="mt-1 text-body text-ink-2">
					Use the arrows, arrow keys or a swipe. Click an image to see it full screen.
				</p>
			</header>
			{(["light", "dark"] as const).map((theme) => (
				<section
					key={theme}
					className={cn(
						theme,
						"grid min-w-0 gap-8 rounded-panel bg-board p-4 text-ink tablet:grid-cols-2 tablet:p-6",
					)}
				>
					<div className="grid min-w-0 content-start gap-4">
						<h2 className="text-h3">Gallery, {theme}</h2>
						<GalleryExample />
					</div>
					<div className="grid content-start gap-4">
						<h2 className="text-h3">Thumbnail, {theme}</h2>
						<ThumbExamples />
					</div>
				</section>
			))}
		</main>
	);
};

export default ProductImagesPage;
