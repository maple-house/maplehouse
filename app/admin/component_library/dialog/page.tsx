import type { Metadata } from "next";
import DialogExamples from "./examples";
import {
	BottomSheetExample,
	MenuExamples,
	PinGateExample,
	PopoverExample,
	SidePanelExamples,
} from "./popups";

export const metadata: Metadata = { title: "Pop-ups and panels · Component library" };

const sections = [
	{ title: "Side panel", note: "480px on the right, full width on a phone.", example: <SidePanelExamples /> },
	{ title: "Bottom sheet", note: "For phones. Drag it between half and full.", example: <BottomSheetExample /> },
	{ title: "Menu", note: "Row actions and the account menu.", example: <MenuExamples /> },
	{ title: "Popover", note: "Same card as the menu.", example: <PopoverExample /> },
	{ title: "PIN gate", note: "The example PIN is 123456. Three wrong tries lock it.", example: <PinGateExample /> },
];

const DialogLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Pop-ups and panels</h1>
				<p className="mt-1 text-body text-ink-2">
					Everything that opens on top of the page. They follow the app theme.
				</p>
			</header>
			<DialogExamples />
			{sections.map(({ title, note, example }) => (
				<section key={title} className="rounded-panel bg-board p-5 shadow-card">
					<h2 className="text-h3">{title}</h2>
					<p className="mt-1 mb-4 text-body text-ink-2">{note}</p>
					<div className="flex flex-wrap gap-2">{example}</div>
				</section>
			))}
		</main>
	);
};

export default DialogLibraryPage;
