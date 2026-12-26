import CopyButton from "@/components/bottons/CopyButton";
import { cn } from "@/lib/utils";

const AddressBlock = ({
	addressLine1,
	addressLine2,
	city,
	state,
	postalCode,
	country,
	className,
}: AddressBlockProps) => {
	const place = [city, state].filter(Boolean).join(", ");
	const lines = [
		addressLine1,
		addressLine2,
		[place, postalCode].filter(Boolean).join(" "),
		country,
	].filter(Boolean);

	if (!lines.length) return <p className={cn("text-body text-ink-3", className)}>No address</p>;

	const text = lines.join("\n");

	return (
		<div className={cn("flex items-start gap-2 text-body text-ink", className)}>
			<p className="min-w-0 wrap-anywhere whitespace-pre-line">{text}</p>
			<CopyButton text={text} label="Copy address" className="-mt-1.5 shrink-0" />
		</div>
	);
};

export default AddressBlock;
