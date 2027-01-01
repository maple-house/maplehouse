import AddAccountForm from "@/components/account/AddAccountForm";

// shortcut: only the invite form, add the partners table when it exists
const PartnersPage = () => (
	<>
		<h1 className="mb-6 text-h2">Partners</h1>
		<section className="max-w-md rounded-panel bg-board p-6 shadow-card">
			<AddAccountForm role="partner" />
		</section>
	</>
);

export default PartnersPage;
