import { sql } from "drizzle-orm";
import { AnyPgColumn, check, varchar } from "drizzle-orm/pg-core";
import { link, notBlank, trimmed } from "./shared";
import { states } from "../defs/state.table";

/**
 * Address columns, the same in every table. Line 2 is the only optional part of an address
 * Use `optionalAddress()` where the whole address may be left out (all parts empty or all filled)
 * @example { ...optionalAddress() } and in the checks: ...addressRules(T, t)
 */
export const optionalAddress = () => ({
	addressLine1: varchar("address_line_1", { length: 200 }),
	addressLine2: varchar("address_line_2", { length: 200 }),
	city: varchar("city", { length: 100 }),
	stateCode: varchar("state_code", { length: 2 }),
	country: varchar("country", { length: 60 }),
	postalCode: varchar("postal_code", { length: 10 }),
});

/**
 * Same columns as `optionalAddress()`, for tables that must have an address.
 * state_code stays nullable in type: it is required only for India (see `addressRules`).
 * @example { ...requiredAddress() }  and in the checks: ...addressRules(T, t)
 */
export const requiredAddress = () => ({
	addressLine1: varchar("address_line_1", { length: 200 }).notNull(),
	addressLine2: varchar("address_line_2", { length: 200 }),
	city: varchar("city", { length: 100 }).notNull(),
	stateCode: varchar("state_code", { length: 2 }),
	country: varchar("country", { length: 60 }).notNull(),
	postalCode: varchar("postal_code", { length: 10 }).notNull(),
});

type AddressCols = Record<
	"addressLine1" | "addressLine2" | "city" | "stateCode" | "country" | "postalCode",
	AnyPgColumn
>;

/**
 * Checks for the address columns:
 * - `<table>_address_check`: every part empty, or line 1, city, country and postal code all filled.
 *   India: state_code required and a 6-digit PIN. Other countries: no Indian state_code.
 * - no blank or space-padded parts; state_code points to `states`.
 * @example (t) => [...addressRules("customers", t)]
 */
export const addressRules = (table: string, t: AddressCols) => [
	check(
		`${table}_address_check`,
		sql`num_nonnulls(${t.addressLine1}, ${t.addressLine2}, ${t.city}, ${t.stateCode}, ${t.country}, ${t.postalCode}) = 0
		OR (num_nulls(${t.addressLine1}, ${t.city}, ${t.country}, ${t.postalCode}) = 0
			AND CASE WHEN ${t.country} = 'India'
				THEN ${t.stateCode} IS NOT NULL AND ${t.postalCode} ~ '^[1-9][0-9]{5}$'
				ELSE ${t.stateCode} IS NULL END)`,
	),
	notBlank(table, t.addressLine1),
	notBlank(table, t.addressLine2),
	trimmed(table, t.city),
	trimmed(table, t.country),
	trimmed(table, t.postalCode),
	link(`${table}_state_code_fkey`, [t.stateCode], [states.code]),
];
