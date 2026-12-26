import { Skeleton } from "../ui/skeleton";

const LoadingLabel = () => (
	<span role="status" className="sr-only">
		Loading
	</span>
);

const PageSkeleton = () => {
	return (
		<div className="grid gap-6">
			<LoadingLabel />
			<div aria-hidden="true" className="grid gap-3">
				<Skeleton className="h-7 w-48" />
				<Skeleton className="h-4 w-72 max-w-full" />
			</div>
			<div aria-hidden="true" className="grid gap-5 rounded-panel bg-board p-6 shadow-card">
				{Array.from({ length: 5 }, (_, i) => (
					<div key={i} className="grid grid-cols-[8rem_1fr] gap-4">
						<Skeleton className="h-4 w-20" />
						<Skeleton className="h-4 w-2/3" />
					</div>
				))}
			</div>
		</div>
	);
};

const GridSkeleton = ({ count = 8 }: GridSkeletonProps) => {
	return (
		<>
			<LoadingLabel />
			{Array.from({ length: count }, (_, i) => (
				<div key={i} aria-hidden="true" className="grid gap-2">
					<Skeleton className="mb-1 aspect-square rounded-xs" />
					<Skeleton className="h-4 w-1/2" />
					<Skeleton className="h-3.5 w-4/5" />
					<Skeleton className="h-3.5 w-2/5" />
				</div>
			))}
		</>
	);
};

const TableSkeleton = ({ columns = 5, rows = 8 }: TableSkeletonProps) => {
	const cells = Array.from({ length: columns }, (_, i) => i);
	const template = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

	return (
		<div className="rounded-panel bg-board p-2 shadow-card">
			<LoadingLabel />
			<div aria-hidden="true" className="divide-y divide-line">
				<div
					style={template}
					className="grid h-9 items-center gap-4 rounded-control bg-sunk px-4"
				>
					{cells.map((cell) => (
						<Skeleton key={cell} className="h-3 w-1/2" />
					))}
				</div>
				{Array.from({ length: rows }, (_, i) => (
					<div key={i} style={template} className="grid h-13 items-center gap-4 px-4">
						{cells.map((cell) => (
							<Skeleton key={cell} className="h-4 w-3/4" />
						))}
					</div>
				))}
			</div>
		</div>
	);
};

export { PageSkeleton, GridSkeleton, TableSkeleton };
