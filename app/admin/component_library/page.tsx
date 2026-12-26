import Link from "next/link";

const ComponentList = () => {
	return (
		<div className="py-30 mx-auto w-225">
			<h1 className="text-4xl p-4">Component List</h1>
			<ul className="text-2xl list-disc px-16">
				<li>
					<Link href="/admin/component_library/button">Buttons</Link>
				</li>
				<li>
					<Link href="/admin/component_library/input">Inputs</Link>
				</li>
				<li>
					<Link href="/admin/component_library/form_field">Form field</Link>
				</li>
				<li>
					<Link href="/admin/component_library/status">Status</Link>
				</li>
				<li>
					<Link href="/admin/component_library/price">Price</Link>
				</li>
				<li>
					<Link href="/admin/component_library/key_value">Key–value list</Link>
				</li>
				<li>
					<Link href="/admin/component_library/address">Address block</Link>
				</li>
				<li>
					<Link href="/admin/component_library/note">Note</Link>
				</li>
				<li>
					<Link href="/admin/component_library/toast">Toast</Link>
				</li>
				<li>
					<Link href="/admin/component_library/empty_state">Empty state</Link>
				</li>
				<li>
					<Link href="/admin/component_library/skeleton">Loading skeleton</Link>
				</li>
				<li>
					<Link href="/admin/component_library/spinner">Spinner</Link>
				</li>
				<li>
					<Link href="/admin/component_library/tooltip">Tooltip</Link>
				</li>
				<li>
					<Link href="/admin/component_library/charts/area_chart">Area chart</Link>
				</li>
				<li>
					<Link href="/admin/component_library/charts/bar_chart">Bar chart</Link>
				</li>
				<li>
					<Link href="/admin/component_library/charts/line_chart">Line chart</Link>
				</li>
				<li>
					<Link href="/admin/component_library/charts/pie_chart">Pie chart</Link>
				</li>
				<li>
					<Link href="/admin/component_library/charts/radar_chart">Radar chart</Link>
				</li>
				<li>
					<Link href="/admin/component_library/charts/radial_chart">Radial chart</Link>
				</li>
				<li>
					<Link href="/admin/component_library/charts/stat_card">Stat card</Link>
				</li>
				<li>
					<Link href="/admin/component_library/timeline">Timeline</Link>
				</li>
				<li>
					<Link href="/admin/component_library/step_track">Step track</Link>
				</li>
				<li>
					<Link href="/admin/component_library/avatar">Avatar</Link>
				</li>
				<li>
					<Link href="/admin/component_library/count">Count</Link>
				</li>
				<li>
					<Link href="/admin/component_library/table">Table</Link>
				</li>
				<li>
					<Link href="/admin/component_library/product_images">Product images</Link>
				</li>
				<li>
					<Link href="/admin/component_library/product_grid">Product grid</Link>
				</li>
				<li>
					<Link href="/admin/component_library/dialog">Pop-ups and panels</Link>
				</li>
			</ul>
		</div>
	);
};

export default ComponentList;
