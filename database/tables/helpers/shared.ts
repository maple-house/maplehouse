import { sql } from "drizzle-orm";
import {
	type AnyPgColumn,
	bigint,
	check,
	foreignKey,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";

/** Email shape: text@domain.tld, no spaces. Use with `matches()`. */
export const EMAIL = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$";
/** Indian mobile number: +91 then 10 digits starting 6-9, e.g. +919876543210. Use with `matches()` */
export const MOBILE_IN = "^\\+91[6-9][0-9]{9}$";
/** International phone: + then 7-15 digits, e.g. +442071234567. Use with `matches()` */
export const PHONE = "^[+][1-9][0-9]{6,14}$";
/** 15-character GSTIN, e.g. 27ABCDE1234F1Z5. Use with `matches()` */
export const GSTIN = "^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$";
/** Invoice / credit note number: prefix-financial year-running number, e.g. INV-2627-000001. Use with `matches()` */
export const DOC_NUMBER = "^[A-Z]{1,4}-[0-9]{4}-[0-9]{6}$";
/** HSN code: 4, 6 or 8 digits, e.g. 4823 or 48239090. Use with `matches()` */
export const HSN = "^[0-9]{4}([0-9]{2}){0,2}$";

/**
 * `created_at` and `updated_at` (timestamptz, not null, default now()).
 * Every table except `history`. The touch trigger keeps them correct.
 * @example { id: runningId(), name: varchar("name", { length: 100 }), ...timestamps() }
 */
export const timestamps = () => ({
	createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * `id bigint generated always as identity` primary key.
 * For internal tables that the frontend never shows.
 * @example { id: runningId(), ... }
 */
export const runningId = () =>
	bigint("id", { mode: "bigint" }).primaryKey().generatedAlwaysAsIdentity();

/**
 * `id uuid default gen_random_uuid()` primary key.
 * For tables whose ids appear in URLs or API responses.
 * @example { id: uuidId(), ... }
 */
export const uuidId = () => uuid("id").primaryKey().defaultRandom();

/**
 * Money column in paise (bigint). Rs.1 = 100 paise.
 * @param name Column name in the database, ending in `_paise` or `_total`, e.g. "mrp_paise".
 * @example mrpPaise: paise("mrp_paise").notNull()
 */
export const paise = (name: string) => bigint(name, { mode: "bigint" });

type Cols = [AnyPgColumn, ...AnyPgColumn[]];

/**
 * Foreign key with the default actions: delete restrict, update restrict.
 * For any other actions, write `foreignKey(...)` by hand.
 * @param name Constraint name: `<table>_<columns>_fkey`, e.g. "orders_customer_id_fkey".
 * @param columns Columns in this table, e.g. `[t.customerId]` or `[t.productId, t.kindId]`.
 * @param foreignColumns Matching columns in the other table, same order, e.g. `[customer.id]`.
 * @example link("orders_customer_id_fkey", [t.customerId], [customers.id])
 */
export const link = (name: string, columns: Cols, foreignColumns: Cols) =>
	foreignKey({ name, columns, foreignColumns }).onUpdate("restrict").onDelete("restrict");

/**
 * Turns a list into SQL: ["a", "b"] -> `'a', 'b'`. Used inside other helpers.
 * @param values Our own constants only, never user input.
 */
export const quoted = (values: readonly string[]) =>
	values.map((v) => `'${v.replaceAll("'", "''")}'`).join(", ");

/**
 * Check `<table>_<column>_trimmed`: no spaces at either end, not empty. NULL passes.
 * Use on names and codes that identify a row or take part in a unique rule.
 * @param table Table name, e.g. "brands".
 * @param col The column, e.g. `t.name`.
 * @example trimmed("brands", t.name)
 */
export const trimmed = (table: string, col: AnyPgColumn) =>
	check(`${table}_${col.name}_trimmed`, sql`${col} = btrim(${col}) AND ${col} <> ''`);

/**
 * Unique index `<table>_<column>_once` on lower(column): "Acme" and "acme" can't both exist.
 * @param table Table name, e.g. "brands".
 * @param col The column, e.g. `t.name`.
 * @example nameOnce("brands", t.name)
 */
export const nameOnce = (table: string, col: AnyPgColumn) =>
	uniqueIndex(`${table}_${col.name}_once`).on(sql`lower(${col})`);

/**
 * Check `<table>_<column>_check`: the value must be one of the list. NULL passes.
 * @param table Table name, e.g. "files".
 * @param col The column, e.g. `t.status`.
 * @param values Allowed values, e.g. FILE_STATUSES. Keep the list `as const` so zod can use it too.
 * @example oneOf("files", t.status, FILE_STATUSES)
 */
export const oneOf = (table: string, col: AnyPgColumn, values: readonly string[]) =>
	check(`${table}_${col.name}_check`, sql`${col} IN (${sql.raw(quoted(values))})`);

/**
 * Check `<table>_<column>_check`: the value must match a regex. NULL passes.
 * @param table Table name, e.g. "accounts".
 * @param col The column, e.g. `t.email`.
 * @param pattern A Postgres regex: EMAIL, MOBILE_IN, PHONE, GSTIN or your own.
 * @example matches("accounts", t.email, EMAIL)
 */
export const matches = (table: string, col: AnyPgColumn, pattern: string) =>
	check(`${table}_${col.name}_check`, sql`${col} ~ ${sql.raw(quoted([pattern]))}`);

/**
 * Check `<table>_<column>_check`: value > 0. NULL passes.
 * @param table Table name, e.g. "files".
 * @param col The column, e.g. `t.bytes`.
 * @example positive("files", t.bytes)
 */
export const positive = (table: string, col: AnyPgColumn) =>
	check(`${table}_${col.name}_check`, sql`${col} > 0`);

/**
 * Check `<table>_<column>_check`: basis points between 0 and 10000 (10000 = 100%) NULL passes.
 * @param table Table name, e.g. "product_variants".
 * @param col The column, e.g. `t.gstBp`.
 * @example bpRange("product_variants", t.gstBp)
 */
export const bpRange = (table: string, col: AnyPgColumn) =>
	check(`${table}_${col.name}_check`, sql`${col} BETWEEN 0 AND 10000`);

/**
 * Check `<table>_<column>_check`: value >= 0. NULL passes.
 * @param table Table name, e.g. "order_lines".
 * @param col The column, e.g. `t.paidPaise`.
 * @example notNegative("order_lines", t.paidPaise)
 */
export const notNegative = (table: string, col: AnyPgColumn) =>
	check(`${table}_${col.name}_check`, sql`${col} >= 0`);

/**
 * Check `<table>_<column>_check`: has at least one non-space character. NULL passes.
 * @param table Table name, e.g. "order_replacements".
 * @param col The column, e.g. `t.reason`.
 * @example notBlank("order_replacements", t.reason)
 */
export const notBlank = (table: string, col: AnyPgColumn) =>
	check(`${table}_${col.name}_check`, sql`${col} ~ '\\S'`);
