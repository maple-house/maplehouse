"use client";

import Link from "next/link";
import { NavigationMenu } from "radix-ui";
import FillUnderline from "@/components/navbar/helpers/FillUnderline";
import { catalogueHref } from "@/constants/CATALOGUE_MENU";

// The photo on the left is PanelPhoto, which stays in place while the lists change
const CategoryPanel = ({ area, category, onShow }: CategoryPanelProps) => {
	const link = (href: string, label: string, image: string) => (
		<NavigationMenu.Link asChild>
			<Link
				href={href}
				onPointerEnter={() => onShow(image)}
				onFocus={() => onShow(image)}
				className="group/fill inline-flex h-12 items-center text-[1.375rem] font-medium tracking-tight text-ink transition-colors duration-200 group-hover/list:text-ink-3 hover:text-ink!"
			>
				<FillUnderline>{label}</FillUnderline>
			</Link>
		</NavigationMenu.Link>
	);

	return (
		<div className="ml-[calc(100%*5/12)] h-104">
			<div className="group/list flex h-full max-w-220 flex-col justify-between px-12 py-9 wide:px-16">
				<ul className="grid grid-cols-2 gap-x-10">
					{category.items.map(({ slug, label, image }) => (
						<li key={slug}>
							{link(catalogueHref(area, category.slug, slug), label, image)}
						</li>
					))}
				</ul>
				<div>
					{link(
						catalogueHref(area, category.slug),
						`All ${category.label.toLowerCase()}`,
						category.image,
					)}
				</div>
			</div>
		</div>
	);
};

export default CategoryPanel;
