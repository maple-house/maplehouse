import { bigint, pgTable, varchar } from "drizzle-orm/pg-core";
import { nameOnce, oneOf, positive, timestamps, trimmed, uuidId } from "../helpers";
import { FILE_STATUSES, FileStatus } from "@/constants/DATABASE";

const T = "files";

export const files = pgTable(
	T,
	{
		id: uuidId(),
		relativePath: varchar("relative_path", { length: 1024 }).notNull(),
		mime: varchar("mime", { length: 255 }).notNull(),
		bytes: bigint("bytes", { mode: "bigint" }).notNull(),
		status: varchar("status", { length: 30 }).$type<FileStatus>().notNull().default("uploaded"),
		...timestamps(),
	},
	(t) => [
		trimmed(T, t.mime),
		trimmed("files", t.relativePath),
		nameOnce("files", t.relativePath),
		positive("files", t.bytes),
		oneOf("files", t.status, FILE_STATUSES),
	],
);

export type File = typeof files.$inferSelect;
export type NewFile = typeof files.$inferInsert;
