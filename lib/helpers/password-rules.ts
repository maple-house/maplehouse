/** Plain data (no functions), so server pages can pass it and the server can validate with it. */
export const defaultPasswordRules: PasswordRule[] = [
	{ label: "At least 1 uppercase letter", pattern: "[A-Z]" },
	{ label: "At least 1 number", pattern: "\\d" },
	{ label: "At least 8 characters", pattern: "^.{8,}$" },
	{ label: "At least 1 symbol (!@#…)", pattern: "[^A-Za-z0-9\\s]" },
];

export const passwordRuleMet = (rule: PasswordRule, value: string) =>
	new RegExp(rule.pattern).test(value);
