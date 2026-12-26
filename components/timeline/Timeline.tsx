import { ArrowRight } from "lucide-react";
import { formatDateTime } from "@/lib/helpers/date";
import { cn } from "@/lib/utils";

const Timeline = ({ entries, className }: TimelineProps) => {
	return (
		<ol className={cn("text-body text-ink", className)}>
			{entries.map(({ id, what, who, at, changes }) => (
				<li
					key={id}
					className="relative pb-6 pl-6 not-last:before:absolute not-last:before:top-2.5 not-last:before:-bottom-2.5 not-last:before:left-1 not-last:before:w-px not-last:before:bg-line-strong last:pb-0"
				>
					<span
						aria-hidden="true"
						className="absolute top-1.5 left-0 size-2.25 rounded-full bg-mute"
					/>
					<div className="font-semibold wrap-anywhere">{what}</div>
					<p className="text-meta wrap-anywhere text-ink-3">
						{who} · <time dateTime={at.toISOString()}>{formatDateTime(at)}</time>
					</p>
					{!!changes?.length && (
						<dl className="mt-2 grid gap-1.5">
							{changes.map(({ label, before, after }) => (
								<div key={label} className="flex flex-wrap items-center gap-x-2">
									<dt className="text-meta text-ink-3">{label}</dt>
									<dd className="flex min-w-0 flex-wrap items-center gap-x-2 wrap-anywhere">
										<span className="sr-only">Before:</span>
										<span className="min-w-0 text-ink-2">{before ?? "—"}</span>
										<ArrowRight
											aria-hidden="true"
											className="size-3.5 shrink-0 text-ink-3"
										/>
										<span className="sr-only">After:</span>
										<span className="min-w-0">{after ?? "—"}</span>
									</dd>
								</div>
							))}
						</dl>
					)}
				</li>
			))}
		</ol>
	);
};

export default Timeline;
