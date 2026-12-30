import Link from "next/link";

const ComponentList = () => {
	return (
		<div className="py-30 mx-auto w-225">
			<h1 className="text-4xl p-4">Component List</h1>
			<ul className="text-2xl list-disc px-16">
				<li>
					<Link href="/admin/component-library/button">Buttons</Link>
				</li>
				<li>
					<Link href="/admin/component-library/input">Inputs</Link>
				</li>
				<li>
					<Link href="/admin/component-library/form-field">Form field</Link>
				</li>
				<li>
					<Link href="/admin/component-library/status">Status</Link>
				</li>
				<li>
					<Link href="/admin/component-library/price">Price</Link>
				</li>
				<li>
					<Link href="/admin/component-library/key-value">Key–value list</Link>
				</li>
				<li>
					<Link href="/admin/component-library/address">Address block</Link>
				</li>
				<li>
					<Link href="/admin/component-library/note">Note</Link>
				</li>
				<li>
					<Link href="/admin/component-library/toast">Toast</Link>
				</li>
				<li>
					<Link href="/admin/component-library/empty-state">Empty state</Link>
				</li>
				<li>
					<Link href="/admin/component-library/skeleton">Loading skeleton</Link>
				</li>
				<li>
					<Link href="/admin/component-library/spinner">Spinner</Link>
				</li>
				<li>
					<Link href="/admin/component-library/tooltip">Tooltip</Link>
				</li>
				<li>
					<Link href="/admin/component-library/charts/area-chart">Area chart</Link>
				</li>
				<li>
					<Link href="/admin/component-library/charts/bar-chart">Bar chart</Link>
				</li>
				<li>
					<Link href="/admin/component-library/charts/line-chart">Line chart</Link>
				</li>
				<li>
					<Link href="/admin/component-library/charts/pie-chart">Pie chart</Link>
				</li>
				<li>
					<Link href="/admin/component-library/charts/radar-chart">Radar chart</Link>
				</li>
				<li>
					<Link href="/admin/component-library/charts/radial-chart">Radial chart</Link>
				</li>
				<li>
					<Link href="/admin/component-library/charts/stat-card">Stat card</Link>
				</li>
				<li>
					<Link href="/admin/component-library/timeline">Timeline</Link>
				</li>
				<li>
					<Link href="/admin/component-library/step-track">Step track</Link>
				</li>
				<li>
					<Link href="/admin/component-library/avatar">Avatar</Link>
				</li>
				<li>
					<Link href="/admin/component-library/count">Count</Link>
				</li>
				<li>
					<Link href="/admin/component-library/table">Table</Link>
				</li>
				<li>
					<Link href="/admin/component-library/product-images">Product images</Link>
				</li>
				<li>
					<Link href="/admin/component-library/product-grid">Product grid</Link>
				</li>
				<li>
					<Link href="/admin/component-library/dialog">Pop-ups and panels</Link>
				</li>
			</ul>
		</div>
	);
};

export default ComponentList;
