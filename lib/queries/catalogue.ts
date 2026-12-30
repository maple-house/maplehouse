import { and, countDistinct, eq, exists, isNull, sql } from "drizzle-orm";
import {
	categories,
	dimensionsOptions,
	priceSheetAssignments,
	priceSheetItems,
	priceSheetVersions,
	productKinds,
	products,
	productVariants,
} from "@/database";
import { db } from "@/lib/db/postgres";

const PAGE_SIZE = 48;

// Same rule as requirement_items_rules in Postgres: active, and in the published version of the partner's sheet
const inPartnersSheet = (partnerId: string) =>
	and(
		eq(productVariants.status, "active"),
		exists(
			db
				.select({ one: sql`1` })
				.from(priceSheetAssignments)
				.innerJoin(
					priceSheetVersions,
					and(
						eq(priceSheetVersions.sheetId, priceSheetAssignments.sheetId),
						eq(priceSheetVersions.status, "published"),
					),
				)
				.innerJoin(priceSheetItems, eq(priceSheetItems.versionId, priceSheetVersions.id))
				.where(
					and(
						eq(priceSheetAssignments.partnerId, partnerId),
						isNull(priceSheetAssignments.endedAt),
						eq(priceSheetItems.variantId, productVariants.id),
						eq(priceSheetItems.excluded, false),
					),
				),
		),
	);

// Size and thickness sit in a separate table for each kind. Edge bands have a width instead of a sheet size
const specs = sql`(
	SELECT variant_id, thickness_mm, dimensions, NULL::numeric AS width_mm FROM laminate_attributes
	UNION ALL SELECT variant_id, thickness_mm, dimensions, NULL FROM louver_attributes
	UNION ALL SELECT variant_id, thickness_mm, dimensions, NULL FROM panel_attributes
	UNION ALL SELECT variant_id, thickness_mm, dimensions, NULL FROM ply_attributes
	UNION ALL SELECT variant_id, thickness_mm, dimensions, NULL FROM moulding_attributes
	UNION ALL SELECT variant_id, thickness_mm, dimensions, NULL FROM flooring_attributes
	UNION ALL SELECT variant_id, thickness_mm, NULL, width_mm FROM edge_band_attributes
) AS specs`;

// One card per product. Only the MRP is read, so dealer prices can never reach the browser
export const findCatalogueProducts = async (viewer: CatalogueViewer, page: number, category?: string) => {
	const where = and(
		viewer.role === "admin" ? undefined : inPartnersSheet(viewer.partnerId),
		category ? sql`lower(${categories.name}) = lower(${category})` : undefined,
	);

	const [rows, [{ total }]] = await Promise.all([
		db
			.selectDistinctOn([products.id], {
				id: products.id,
				code: products.code,
				name: products.name,
				mrpPaise: productVariants.mrpPaise,
				thicknessMm: sql<string | null>`specs.thickness_mm`,
				widthMm: sql<string | null>`specs.width_mm`,
				lengthFt: dimensionsOptions.lengthFt,
				widthFt: dimensionsOptions.widthFt,
			})
			.from(products)
			.innerJoin(productKinds, eq(productKinds.id, products.kindId))
			.innerJoin(categories, eq(categories.id, productKinds.categoryId))
			.leftJoin(productVariants, eq(productVariants.productId, products.id))
			.leftJoin(specs, sql`specs.variant_id = ${productVariants.id}`)
			.leftJoin(dimensionsOptions, sql`${dimensionsOptions.code} = specs.dimensions`)
			.where(where)
			.orderBy(products.id, sql`${productVariants.isMain} DESC NULLS LAST`, productVariants.id)
			.limit(PAGE_SIZE)
			.offset((page - 1) * PAGE_SIZE),
		db
			.select({ total: countDistinct(products.id) })
			.from(products)
			.innerJoin(productKinds, eq(productKinds.id, products.kindId))
			.innerJoin(categories, eq(categories.id, productKinds.categoryId))
			.leftJoin(productVariants, eq(productVariants.productId, products.id))
			.where(where),
	]);

	return {
		total,
		products: rows.map(({ id, widthMm, lengthFt, widthFt, ...row }) => ({
			...row,
			id: String(id),
			size:
				lengthFt && widthFt ? `${Number(lengthFt)} × ${Number(widthFt)} ft`
				: widthMm ? `${Number(widthMm)} mm wide`
				: null,
		})),
	};
};
