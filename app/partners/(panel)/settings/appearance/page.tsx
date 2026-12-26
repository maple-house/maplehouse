import ThemeSelect from "@/components/theme/ThemeSelect";

const AppearancePage = () => (
	<>
		<h1 className="mb-6 text-h2">Appearance</h1>
		<section className="rounded-panel bg-board p-6 shadow-card">
			<ThemeSelect />
		</section>
	</>
);

export default AppearancePage;
