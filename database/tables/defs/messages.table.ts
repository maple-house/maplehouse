import { check, jsonb, pgTable, varchar } from "drizzle-orm/pg-core";
import { oneOf, quoted, runningId, timestamps, trimmed } from "../helpers";
import {
	MESSAGE_CHANNELS,
	MESSAGE_STATUSES,
	MessageChannel,
	MessageStatus,
	SECRET_TEMPLATES,
} from "@/constants/DATABASE";
import { sql } from "drizzle-orm";

const T = "messages";

export const messages = pgTable(
	T,
	{
		id: runningId(),
		uniqueKey: varchar("unique_key", { length: 200 }).notNull().unique(),
		channel: varchar("channel", { length: 30 }).$type<MessageChannel>().notNull(),
		template: varchar("template", { length: 50 }).notNull(),
		payload: jsonb("payload").notNull(),
		status: varchar("status", { length: 30 })
			.$type<MessageStatus>()
			.notNull()
			.default("waiting"),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.uniqueKey),
		oneOf(T, t.channel, MESSAGE_CHANNELS),
		// Matches JSON keys at any depth, in any case; text values never match
		check(
			`${T}_payload_check`,
			sql`${t.payload}::text !~* '"(link|url|token|otp|pin|password|login_code|secret)":'`,
		),
		oneOf(T, t.status, MESSAGE_STATUSES),
		check(
			`${T}_template_check`,
			sql`${t.template} NOT IN (${sql.raw(quoted(SECRET_TEMPLATES))})`,
		),
	],
);

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
