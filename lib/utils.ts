import { createCn } from "cn/config";

export const cn = createCn({
	extend: {
		theme: {
			text: ["display", "h1", "h2", "h3", "body", "nav", "meta", "code", "figure"],
			radius: ["swatch", "control", "chip", "panel", "screen"],
			shadow: ["card", "1", "2"],
		},
	},
});
