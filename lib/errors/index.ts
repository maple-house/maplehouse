import { DatabaseError } from "pg";

// An error the user may read. Anything else becomes "Something went wrong."
export class AppError extends Error {
	constructor(
		readonly code: string,
		message: string,
		readonly fields?: Record<string, string>,
	) {
		super(message);
		this.name = "AppError";
	}
}

// Unique indexes a user can hit: the field to mark and what to say
const TAKEN: Record<string, { field: string; message: string }> = {
	accounts_email_once: { field: "email", message: "This email is already used" },
	accounts_mobile_once: { field: "mobile", message: "This mobile number is already used" },
	one_customer_mobile: {
		field: "mobile",
		message: "You already have a customer with this number",
	},
};

// fail() codes that mean our code is wrong, not the user
const OUR_BUGS = ["inside_only", "no_change", "one_row"];

// Turns known errors into an AppError, and gives null for the unexpected ones
export const toAppError = (error: unknown) => {
	if (error instanceof AppError) return error;

	// Drizzle wraps the Postgres error in `cause`
	const pg = error instanceof Error && error.cause instanceof DatabaseError ? error.cause : error;
	if (!(pg instanceof DatabaseError)) return null;

	// Raised by fail() in our database functions: the code is in DETAIL
	if (pg.code === "P0001" && pg.detail && !OUR_BUGS.includes(pg.detail))
		return new AppError(pg.detail, pg.message);

	const taken = pg.code === "23505" && TAKEN[pg.constraint ?? ""];
	if (taken) return new AppError("taken", taken.message, { [taken.field]: taken.message });

	return null;
};
