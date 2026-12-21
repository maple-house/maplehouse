import {
	check,
	index,
	integer,
	pgTable,
	smallint,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { bpRange, link, oneOf, timestamps, uuidId } from "../helpers";
import { REQUIREMENT_STATUSES, RequirementStatus } from "@/constants/DATABASE";
import { customers } from "./customers.table";
import { partners } from "./partners.table";
import { sql } from "drizzle-orm";

const T = "requirements";

export const requirements = pgTable(
	T,
	{
		id: uuidId(),
		partnerId: uuid("partner_id").notNull(),
		slot: smallint("slot").notNull(),
		status: varchar("status", { length: 30 })
			.$type<RequirementStatus>()
			.notNull()
			.default("editable"),
		customerId: uuid("customer_id"),
		targetBp: integer("target_bp"),
		...timestamps(),
	},
	(t) => [
		link(`${T}_customer_id_fkey`, [t.customerId], [customers.id]),
		link(`${T}_partner_id_fkey`, [t.partnerId], [partners.id]),
		check(`${T}_slot_check`, sql`${t.slot} BETWEEN 1 AND 5`),
		oneOf(T, t.status, REQUIREMENT_STATUSES),
		bpRange(T, t.targetBp),
		uniqueIndex("five_requirements")
			.on(t.partnerId, t.slot)
			.where(sql`${t.status} NOT IN ('ordered', 'closed')`),
		index(`${T}_by_partner`).on(t.partnerId),
	],
);

export type Requirement = typeof requirements.$inferSelect;
export type NewRequirement = typeof requirements.$inferInsert;
