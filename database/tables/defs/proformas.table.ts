import {
	bigint,
	check,
	index,
	jsonb,
	pgTable,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { link, notBlank, oneOf, timestamps, uuidId } from "../helpers";
import { PROFORMA_STATUSES, ProformaStatus } from "@/constants/DATABASE";
import { customers } from "./customers.table";
import { partners } from "./partners.table";
import { requirements } from "./requirements.table";
import { stockChecks } from "./stockChecks.table";
import { admins } from "./admins.table";
import { sql } from "drizzle-orm";

const T = "proformas";

export const proformas = pgTable(
	T,
	{
		id: uuidId(),
		number: bigint("number", { mode: "bigint" }).notNull().generatedAlwaysAsIdentity().unique(),
		requirementId: uuid("requirement_id").notNull(),
		stockCheckId: uuid("stock_check_id").notNull(),
		partnerId: uuid("partner_id").notNull(),
		customerId: uuid("customer_id").notNull(),
		customerCopy: jsonb("customer_copy").notNull(),
		status: varchar("status", { length: 30 }).notNull().$type<ProformaStatus>().default("open"),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		mrpTotal: bigint("mrp_total", { mode: "bigint" }).notNull(),
		dealerTotal: bigint("dealer_total", { mode: "bigint" }).notNull(),
		totalPaise: bigint("total_paise", { mode: "bigint" }).notNull(),
		cancelReason: varchar("cancel_reason", { length: 500 }),
		extendReason: varchar("extend_reason", { length: 500 }),
		stockOverrideBy: uuid("stock_override_by"),
		stockOverrideReason: varchar("stock_override_reason", { length: 500 }),
		...timestamps(),
	},
	(t) => [
		notBlank(T, t.cancelReason),
		notBlank(T, t.extendReason),
		notBlank(T, t.stockOverrideReason),
		link(`${T}_customer_id_fkey`, [t.customerId], [customers.id]),
		link(`${T}_partner_id_fkey`, [t.partnerId], [partners.id]),
		link(`${T}_requirement_id_fkey`, [t.requirementId], [requirements.id]),
		link(`${T}_stock_check_id_fkey`, [t.stockCheckId], [stockChecks.id]),
		link(`${T}_stock_override_by_fkey`, [t.stockOverrideBy], [admins.id]),
		check(`${T}_check`, sql`${t.totalPaise} BETWEEN ${t.dealerTotal} AND ${t.mrpTotal}`),
		check(
			`${T}_check1`,
			sql`num_nonnulls(${t.stockOverrideBy}, ${t.stockOverrideReason}) in (0, 2)`,
		),
		oneOf(T, t.status, PROFORMA_STATUSES),
		uniqueIndex("one_live_proforma")
			.on(t.requirementId)
			.where(sql`${t.status} IN ('open', 'payment_marked')`),
		index("proformas_by_requirement").on(t.requirementId),
	],
);

export type Proforma = typeof proformas.$inferSelect;
export type NewProforma = typeof proformas.$inferInsert;
