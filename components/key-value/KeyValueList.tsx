import { cn } from "@/lib/utils";

const KeyValueList = ({ groups, className }: KeyValueListProps) => {
	return (
		<div className={cn("divide-y divide-line text-body", className)}>
			{groups.map((rows, i) => (
				<dl key={i} className="grid gap-2 py-4 first:pt-0 last:pb-0">
					{rows.map(({ label, value }) => (
						<div key={label} className="grid grid-cols-[8rem_1fr] items-baseline gap-4">
							<dt className="text-meta text-ink-3">{label}</dt>
							<dd className="min-w-0 wrap-anywhere text-ink">{value ?? "—"}</dd>
						</div>
					))}
				</dl>
			))}
		</div>
	);
};

export default KeyValueList;
