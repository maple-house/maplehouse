import Image from "next/image";
import Link from "next/link";
import { DarkLogoOutline, LightLogoOutline } from "@/constants/ASSESTS";
import { cn } from "@/lib/utils";

// The dark logo on the light theme and the light logo on the dark theme, for contrast
const Brand = ({ href, className }: BrandProps) => (
	<Link
		href={href}
		aria-label="Maple House home"
		className={cn(
			"flex h-12 shrink-0 items-center gap-2.5 overflow-hidden rounded-control text-[1.3125rem] font-bold tracking-tight whitespace-nowrap text-brand select-none [-webkit-tap-highlight-color:transparent]",
			className,
		)}
	>
		<span className="grid size-12 shrink-0 place-items-center rounded-control bg-brand group-data-[collapsible=icon]:size-10">
			<Image
				src={DarkLogoOutline}
				alt=""
				loading="eager"
				className="h-8 w-auto group-data-[collapsible=icon]:h-6.5 dark:hidden"
			/>
			<Image
				src={LightLogoOutline}
				alt=""
				loading="eager"
				className="hidden h-8 w-auto group-data-[collapsible=icon]:h-6.5 dark:block"
			/>
		</span>
		Maple House
	</Link>
);

export default Brand;
