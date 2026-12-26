import { formatPrice } from "@/lib/helpers/price";
import { cn } from "@/lib/utils";

const Price = ({ paise, unit, showPaise, className }: PriceProps) => {
	return (
		<span className={cn("whitespace-nowrap tabular-nums", className)}>
			{formatPrice(paise, showPaise)}
			{unit && <span className="font-normal text-ink-2"> {unit}</span>}
		</span>
	);
};

export default Price;
