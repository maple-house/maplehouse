import type { Metadata } from "next";
import ToastExamples from "./examples";

export const metadata: Metadata = { title: "Toast · Component library" };

const ToastLibraryPage = () => {
	return (
		<main className="mx-auto grid w-full max-w-300 gap-6 p-8">
			<header>
				<h1 className="text-h2">Toast</h1>
				<p className="mt-1 text-body text-ink-2">
					A short answer to something the user just did. Toasts follow the app theme.
				</p>
			</header>
			<ToastExamples />
		</main>
	);
};

export default ToastLibraryPage;
