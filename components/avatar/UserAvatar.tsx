import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TINTS } from "@/constants/TINTS";
import { cn } from "@/lib/utils";

// Figtree capitals are 0.7 of the font size. Each pair leaves a whole-pixel gap above and below them
const sizes = {
	sm: { circle: "size-6.25", text: "text-[0.625rem]" }, // 25px, capitals 7px
	md: { circle: "size-7", text: "text-[calc(0.5rem/0.7)]" }, // 28px, capitals 8px
	lg: { circle: "size-9", text: "text-[calc(0.625rem/0.7)]" }, // 36px, capitals 10px
	xl: { circle: "size-12", text: "text-[1.25rem]" }, // 48px, capitals 14px
	"2xl": { circle: "size-16", text: "text-[calc(1.125rem/0.7)]" }, // 64px, capitals 18px
};

const initials = (name: string) => {
	const words = name.trim().split(/\s+/);
	const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
	return picked
		.map((word) => [...word][0])
		.join("")
		.toUpperCase();
};

// Figtree leaves more blank space beside straight letter sides than round or slanted ones
const nudge = (text: string) => {
	const left = /^[BDEFHIKLMNPRU]/.test(text);
	const right = /[HIJMNU]$/.test(text);
	return (
		left === right ? undefined
		: left ? "-translate-x-[0.03em]"
		: "translate-x-[0.03em]"
	);
};

// The same name always gets the same colour
const tint = (name: string) => {
	const tints = Object.values(TINTS);
	const hash = [...name.trim()].reduce((n, c) => (n * 31 + c.codePointAt(0)!) % 997, 0);
	return tints[hash % tints.length];
};

const UserAvatar = ({ name, size = "md", showName, className }: UserAvatarProps) => {
	const text = initials(name);
	const avatar = (
		<Avatar
			{...(showName ? { "aria-hidden": true } : { role: "img", "aria-label": name })}
			className={cn("after:hidden", sizes[size].circle, !showName && className)}
		>
			<AvatarFallback className={cn("font-semibold", tint(name), sizes[size].text)}>
				<span
					className={cn(
						// Ink mixed in, as the plain tint colours are too light for small letters
						"text-[color-mix(in_oklab,currentColor_65%,var(--ink))] [text-box:trim-both_cap_alphabetic]",
						nudge(text),
					)}
				>
					{text}
				</span>
			</AvatarFallback>
		</Avatar>
	);

	if (!showName) return avatar;

	return (
		<span className={cn("inline-flex max-w-full items-center gap-2", className)}>
			{avatar}
			<span className="truncate">{name}</span>
		</span>
	);
};

export default UserAvatar;
