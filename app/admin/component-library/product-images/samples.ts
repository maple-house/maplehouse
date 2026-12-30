// Drawn in code until there is file storage. Real images come from variant_media
const draw = (body: string) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">${body}</svg>`)}`;

const grain = (colour: string, seed: number, across = false) =>
	`<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${across ? "0.004 0.09" : "0.09 0.004"}" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.07  0 0 0 0 0.03  1.6 0 0 0 -0.55"/></filter><rect width="800" height="800" fill="${colour}"/><rect width="800" height="800" filter="url(#g)"/>`;

const COLOURS = ["#c89f6f", "#8a5a3a", "#d9c3a0", "#9c8468", "#b8b2a7", "#a9744a"];

export const sampleImages = (n: number, name: string): ProductImage[] => {
	const colour = COLOURS[n % COLOURS.length];
	const image = (purpose: ProductImage["purpose"], alt: string, body: string, i = 0) => ({
		id: `${n}-${purpose}-${i}`,
		src: draw(body),
		alt: `${name}, ${alt}`,
		purpose,
	});

	return [
		image("swatch", "swatch", grain(colour, n)),
		image(
			"main",
			"sheet",
			`<linearGradient id="w" x2="1" y2="1"><stop stop-color="#d9dad8"/><stop offset="1" stop-color="#bfc1c0"/></linearGradient><rect width="800" height="800" fill="url(#w)"/><rect y="610" width="800" height="190" fill="#adb0af"/><path d="M505 200l16 8v404h-16z" fill="#0003"/><path d="M285 612h240l60 26H330z" fill="#0002"/><svg x="285" y="195" width="222" height="417" viewBox="285 195 222 417">${grain(colour, n)}</svg><path d="M205 560h70v66h-70z" fill="#a98c6b"/><path d="M200 552h80v10h-80z" fill="#c2a683"/><path d="M218 500h44l8 34h-60z" fill="#f6efe0"/><path d="M237 534h6v18h-6z" fill="#8b7355"/>`,
		),
		image(
			"render",
			"on a cabinet",
			`<rect width="800" height="800" fill="#e6e0d6"/><rect y="640" width="800" height="160" fill="#b9ab98"/><svg x="100" y="240" width="600" height="400" viewBox="100 240 600 400">${grain(colour, n + 1)}</svg><path d="M300 240v400M500 240v400" stroke="#0005" stroke-width="4"/><path d="M280 420v50M320 420v50M520 420v50" stroke="#222" stroke-width="8" stroke-linecap="round"/>`,
		),
		image("gallery", "grain across", grain(colour, n + 2, true), 1),
		image("gallery", "close-up", `<g transform="scale(2.5)">${grain(colour, n + 3)}</g>`, 2),
		image(
			"info",
			"size",
			`<rect width="800" height="800" fill="#fff"/><rect x="280" y="120" width="240" height="480" fill="${colour}"/><path d="M280 640h240M560 120v480" stroke="#333" stroke-width="3"/><g font-family="sans-serif" font-size="32" fill="#333"><text x="400" y="690" text-anchor="middle">1220 mm</text><text x="580" y="370">2440 mm</text></g>`,
		),
	];
};
