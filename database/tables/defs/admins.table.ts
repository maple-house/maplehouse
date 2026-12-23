import { check, pgTable, uuid, varchar } from "drizzle-orm/pg-core";
import { accounts } from "./accounts.table";
import { sql } from "drizzle-orm";
import { link, timestamps } from "../helpers";

const T = "admins";

export const admins = pgTable(
	T,
	{
		id: uuid("id").primaryKey(),
		role: varchar("role", { length: 30 }).notNull().default("admin"),
		...timestamps(),
	},
	(t) => [
		link(`${T}_id_role_fkey`, [t.id, t.role], [accounts.id, accounts.role]),
		check(`${T}_role_check`, sql`${t.role} = 'admin'`),
	],
);

export type Admin = typeof admins.$inferSelect;
export type NewAdmin = typeof admins.$inferInsert;
