import type { AccountRole } from "./DATABASE";
import ROUTES from "./ROUTES";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// where each role lands after login
export const START_PAGE: Record<AccountRole, string> = {
	admin: ROUTES.ADMIN.DASHBOARD,
	partner: ROUTES.PARTNER.CATALOGUE,
};

// How long a login lasts, in seconds
export const SESSION_SECONDS: Record<AccountRole, number> = { admin: 7 * DAY, partner: 30 * DAY };

// Password accepted, email code still missing
export const CODE_STEP_SECONDS = 12 * HOUR;

export const PASSWORD = {
	// Wrong passwords for one email from one address, then that address waits a day
	TRIES: 10,
	TRIES_SECONDS: DAY,
	// From this wrong password on, each one adds a growing wait
	FREE_TRIES: 3,
	FIRST_WAIT_SECONDS: 3 * MINUTE,
	WAIT_GROWTH: 1.5,
	// Wrong passwords for one email from everywhere
	EMAIL_TRIES: 50,
	EMAIL_SECONDS: HOUR,
};

export const CODE = {
	SECONDS: 10 * MINUTE,
	TRIES: 3,
	SENDS: 3,
	SENDS_SECONDS: DAY,
	RESEND_SECONDS: 30,
};

// The "set your password" link in a new account's email
export const INVITE_SECONDS = 30 * MINUTE;

// After every code and every try is used up
export const LOCK_SECONDS = DAY;

export const SUPPORT_EMAIL = "info@maplehouse.in";
