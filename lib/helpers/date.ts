// Days are plain "yyyy-MM-dd" text, so no time zone can shift them.
const pad = (n: number) => String(n).padStart(2, "0");

export const todayInIndia = () =>
	new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const dayToDate = (day: string) => {
	const [year, month, date] = day.split("-").map(Number);
	return new Date(year, month - 1, date);
};

export const dateToDay = (date: Date) =>
	`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const formatDay = (day: string) =>
	dayToDate(day).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const isDay = (text?: string | null) => /^\d{4}-\d{2}-\d{2}$/.test(text ?? "");

// "23/12/2026" to "2026-12-23". Undefined when unfinished or not a real date.
export const typedToDay = (text: string) => {
	const day = text.split("/").reverse().join("-");
	return isDay(day) && dateToDay(dayToDate(day)) === day ? day : undefined;
};

export const dayToTyped = (day: string) => day.split("-").reverse().join("/");

// Months are "yyyy-mm" text
export const formatMonth = (month: string, name: "long" | "short" = "long") =>
	dayToDate(`${month}-01`).toLocaleDateString("en-IN", { month: name, year: "numeric" });

// A moment, always shown in Indian time
export const formatDateTime = (at: Date) =>
	at.toLocaleString("en-IN", {
		timeZone: "Asia/Kolkata",
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
