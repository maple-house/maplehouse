import { VARIANT_MEDIA_PURPOSE, VariantMediaPurpose } from "@/constants/DATABASE";
import { bigint, pgTable, primaryKey, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { link, oneOf, timestamps } from "../helpers";
import { files } from "./files.table";
import { productVariants } from "./productVariants.table";
import { sql } from "drizzle-orm";

const T = "variant_media";

export const variantMedia = pgTable(
	T,
	{
		variantId: bigint("variant_id", { mode: "bigint" }).notNull(),
		fileId: uuid("file_id").notNull(),
		purpose: varchar("purpose", { length: 30 }).$type<VariantMediaPurpose>().notNull(),
		...timestamps(),
	},
	(t) => [
		primaryKey({ name: "variant_media_pkey", columns: [t.variantId, t.fileId, t.purpose] }),
		link("variant_media_file_id_fkey", [t.fileId], [files.id]),
		link("variant_media_variant_id_fkey", [t.variantId], [productVariants.id]),
		oneOf("variant_media", t.purpose, VARIANT_MEDIA_PURPOSE),
		uniqueIndex("one_picture_each")
			.on(t.variantId, t.purpose)
			.where(sql`${t.purpose} IN ('thumbnail', 'main', 'swatch')`),
	],
);

export type VariantMedia = typeof variantMedia.$inferSelect;
export type NewVariantMedia = typeof variantMedia.$inferInsert;
