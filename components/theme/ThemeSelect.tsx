"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Select } from "@/components/inputs/CustomSelect";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";

const THEMES = [
	{ value: "light", label: "Light" },
	{ value: "dark", label: "Dark" },
	{ value: "system", label: "System" },
];

const noop = () => () => {};

const ThemeSelect = () => {
	const { theme, setTheme } = useTheme();
	// The server cannot know the saved theme, so the choice shows only in the browser
	const mounted = useSyncExternalStore(
		noop,
		() => true,
		() => false,
	);

	return (
		<Field className="max-w-80">
			<FieldLabel htmlFor="theme">Theme</FieldLabel>
			<Select
				id="theme"
				aria-describedby="theme-hint"
				options={THEMES}
				value={mounted ? theme : null}
				onChange={setTheme}
				placeholder=""
			/>
			<FieldDescription id="theme-hint" className="text-meta">
				System follows your device. The choice is saved on this browser.
			</FieldDescription>
		</Field>
	);
};

export default ThemeSelect;
