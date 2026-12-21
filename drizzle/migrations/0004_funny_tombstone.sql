CREATE TYPE "public"."bend_options" AS ENUM('non-bendable', 'semi-bendable', '90-degree-bendable');--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role" varchar(30) NOT NULL,
	"status" varchar(30) DEFAULT 'invited' NOT NULL,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100) NOT NULL,
	"gender" varchar(30),
	"email" varchar(254) NOT NULL,
	"email_verified_at" timestamp with time zone,
	"mobile" varchar(13) NOT NULL,
	"mobile_verified_at" timestamp with time zone,
	"password_hash" varchar(255),
	"session_version" integer DEFAULT 1 NOT NULL,
	"deactivation_reason" varchar(500),
	"login_locked_until" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "accounts_id_role_key" UNIQUE("id","role"),
	CONSTRAINT "accounts_first_name_trimmed" CHECK ("accounts"."first_name" = btrim("accounts"."first_name") AND "accounts"."first_name" <> ''),
	CONSTRAINT "accounts_last_name_trimmed" CHECK ("accounts"."last_name" = btrim("accounts"."last_name") AND "accounts"."last_name" <> ''),
	CONSTRAINT "accounts_gender_trimmed" CHECK ("accounts"."gender" = btrim("accounts"."gender") AND "accounts"."gender" <> ''),
	CONSTRAINT "accounts_password_hash_check" CHECK ("accounts"."password_hash" ~ '\S'),
	CONSTRAINT "accounts_status_check" CHECK ("accounts"."status" IN ('invited', 'active', 'restricted', 'deactivated')),
	CONSTRAINT "accounts_email_check" CHECK ("accounts"."email" ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
	CONSTRAINT "accounts_mobile_check" CHECK ("accounts"."mobile" ~ '^\+91[6-9][0-9]{9}$'),
	CONSTRAINT "accounts_role_check" CHECK ("accounts"."role" IN ('admin', 'partner')),
	CONSTRAINT "accounts_check" CHECK ("accounts"."status" <> 'active' OR ("accounts"."password_hash" IS NOT NULL AND "accounts"."email_verified_at" IS NOT NULL)),
	CONSTRAINT "accounts_check1" CHECK (NOT ("accounts"."status" = 'active' AND "accounts"."role" = 'partner') OR "accounts"."mobile_verified_at" IS NOT NULL),
	CONSTRAINT "accounts_check2" CHECK ("accounts"."status" NOT IN ('restricted', 'deactivated') OR "accounts"."deactivation_reason" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "admins" (
	"id" uuid PRIMARY KEY NOT NULL,
	"role" varchar(30) DEFAULT 'admin' NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "admins_role_check" CHECK ("admins"."role" = 'admin')
);
--> statement-breakpoint
CREATE TABLE "partners" (
	"id" uuid PRIMARY KEY NOT NULL,
	"role" varchar(30) DEFAULT 'partner' NOT NULL,
	"profession" varchar(30),
	"profession_other" varchar(100),
	"firm_name" varchar(200),
	"address_line_1" varchar(200),
	"address_line_2" varchar(200),
	"city" varchar(100),
	"state_code" varchar(2),
	"country" varchar(60),
	"postal_code" varchar(10),
	"default_target_bp" integer,
	"pin_hash" varchar(255),
	"pin_locked_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "partners_address_check" CHECK (num_nonnulls("partners"."address_line_1", "partners"."address_line_2", "partners"."city", "partners"."state_code", "partners"."country", "partners"."postal_code") = 0
		OR (num_nulls("partners"."address_line_1", "partners"."city", "partners"."country", "partners"."postal_code") = 0
			AND CASE WHEN "partners"."country" = 'India'
				THEN "partners"."state_code" IS NOT NULL AND "partners"."postal_code" ~ '^[1-9][0-9]{5}$'
				ELSE "partners"."state_code" IS NULL END)),
	CONSTRAINT "partners_address_line_1_check" CHECK ("partners"."address_line_1" ~ '\S'),
	CONSTRAINT "partners_address_line_2_check" CHECK ("partners"."address_line_2" ~ '\S'),
	CONSTRAINT "partners_city_trimmed" CHECK ("partners"."city" = btrim("partners"."city") AND "partners"."city" <> ''),
	CONSTRAINT "partners_country_trimmed" CHECK ("partners"."country" = btrim("partners"."country") AND "partners"."country" <> ''),
	CONSTRAINT "partners_postal_code_trimmed" CHECK ("partners"."postal_code" = btrim("partners"."postal_code") AND "partners"."postal_code" <> ''),
	CONSTRAINT "partners_profession_trimmed" CHECK ("partners"."profession" = btrim("partners"."profession") AND "partners"."profession" <> ''),
	CONSTRAINT "partners_profession_other_trimmed" CHECK ("partners"."profession_other" = btrim("partners"."profession_other") AND "partners"."profession_other" <> ''),
	CONSTRAINT "partners_firm_name_trimmed" CHECK ("partners"."firm_name" = btrim("partners"."firm_name") AND "partners"."firm_name" <> ''),
	CONSTRAINT "partners_pin_hash_check" CHECK ("partners"."pin_hash" ~ '\S'),
	CONSTRAINT "partners_default_target_bp_check" CHECK ("partners"."default_target_bp" >= 0 AND "partners"."default_target_bp" <= 10000),
	CONSTRAINT "partners_role_check" CHECK ("partners"."role" = 'partner')
);
--> statement-breakpoint
CREATE TABLE "partner_bank_accounts" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "partner_bank_accounts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"partner_id" uuid NOT NULL,
	"holder_name" varchar(200) NOT NULL,
	"account_number" varchar(18) NOT NULL,
	"ifsc" varchar(11) NOT NULL,
	"bank_name" varchar(100) NOT NULL,
	"status" varchar(30) DEFAULT 'pending' NOT NULL,
	"decided_by" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "partner_bank_accounts_holder_name_trimmed" CHECK ("partner_bank_accounts"."holder_name" = btrim("partner_bank_accounts"."holder_name") AND "partner_bank_accounts"."holder_name" <> ''),
	CONSTRAINT "partner_bank_accounts_bank_name_trimmed" CHECK ("partner_bank_accounts"."bank_name" = btrim("partner_bank_accounts"."bank_name") AND "partner_bank_accounts"."bank_name" <> ''),
	CONSTRAINT "partner_bank_accounts_ifsc_check" CHECK ("partner_bank_accounts"."ifsc" ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
	CONSTRAINT "partner_bank_accounts_account_number_check" CHECK ("partner_bank_accounts"."account_number" ~ '^[0-9]{9,18}$'),
	CONSTRAINT "partner_bank_accounts_check" CHECK (("partner_bank_accounts"."status" = 'pending') = ("partner_bank_accounts"."decided_by" IS NULL)),
	CONSTRAINT "partner_bank_accounts_status_check" CHECK ("partner_bank_accounts"."status" IN ('pending', 'approved', 'rejected', 'replaced'))
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"name" varchar(100) NOT NULL,
	"deprecated_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "categories_name_trimmed" CHECK ("categories"."name" = btrim("categories"."name") AND "categories"."name" <> '')
);
--> statement-breakpoint
CREATE TABLE "product_kinds" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "product_kinds_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"kind" varchar(50) NOT NULL,
	"category_id" smallint NOT NULL,
	"attribute_table" varchar(70) NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "product_kinds_attribute_table_check" CHECK ("product_kinds"."attribute_table" ~ '^[a-z_]+$'),
	CONSTRAINT "product_kinds_kind_trimmed" CHECK ("product_kinds"."kind" = btrim("product_kinds"."kind") AND "product_kinds"."kind" <> '')
);
--> statement-breakpoint
CREATE TABLE "brands" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "brands_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(100) NOT NULL,
	"address_line_1" varchar(200),
	"address_line_2" varchar(200),
	"city" varchar(100),
	"state_code" varchar(2),
	"country" varchar(60),
	"postal_code" varchar(10),
	"sales_contact" varchar(20),
	"warehouse_contact" varchar(20),
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "brands_id_name_key" UNIQUE("id","name"),
	CONSTRAINT "brands_sales_contact_format_check" CHECK ("brands"."sales_contact" ~ '^[+][1-9][0-9]{6,14}$'),
	CONSTRAINT "brands_warehouse_contact_format_check" CHECK ("brands"."warehouse_contact" ~ '^[+][1-9][0-9]{6,14}$'),
	CONSTRAINT "brands_address_check" CHECK (num_nonnulls("brands"."address_line_1", "brands"."address_line_2", "brands"."city", "brands"."state_code", "brands"."country", "brands"."postal_code") = 0
		OR (num_nulls("brands"."address_line_1", "brands"."city", "brands"."country", "brands"."postal_code") = 0
			AND CASE WHEN "brands"."country" = 'India'
				THEN "brands"."state_code" IS NOT NULL AND "brands"."postal_code" ~ '^[1-9][0-9]{5}$'
				ELSE "brands"."state_code" IS NULL END)),
	CONSTRAINT "brands_address_line_1_check" CHECK ("brands"."address_line_1" ~ '\S'),
	CONSTRAINT "brands_address_line_2_check" CHECK ("brands"."address_line_2" ~ '\S'),
	CONSTRAINT "brands_city_trimmed" CHECK ("brands"."city" = btrim("brands"."city") AND "brands"."city" <> ''),
	CONSTRAINT "brands_country_trimmed" CHECK ("brands"."country" = btrim("brands"."country") AND "brands"."country" <> ''),
	CONSTRAINT "brands_postal_code_trimmed" CHECK ("brands"."postal_code" = btrim("brands"."postal_code") AND "brands"."postal_code" <> ''),
	CONSTRAINT "brands_name_trimmed" CHECK ("brands"."name" = btrim("brands"."name") AND "brands"."name" <> '')
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "collections_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"brand_id" bigint NOT NULL,
	"name" varchar(100) NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "collections_id_brand_id_key" UNIQUE("id","brand_id"),
	CONSTRAINT "collections_name_trimmed" CHECK ("collections"."name" = btrim("collections"."name") AND "collections"."name" <> '')
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "products_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kind_id" smallint NOT NULL,
	"brand_id" bigint NOT NULL,
	"brand_name" varchar(100) NOT NULL,
	"collection_id" bigint,
	"name" varchar(100),
	"code" varchar(50),
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "products_id_kind_id_key" UNIQUE("id","kind_id"),
	CONSTRAINT "products_brand_id_code_key" UNIQUE("brand_id","code"),
	CONSTRAINT "products_check" CHECK (num_nonnulls("products"."name", "products"."code") >= 1),
	CONSTRAINT "products_name_trimmed" CHECK ("products"."name" = btrim("products"."name") AND "products"."name" <> ''),
	CONSTRAINT "products_code_trimmed" CHECK ("products"."code" = btrim("products"."code") AND "products"."code" <> '')
);
--> statement-breakpoint
CREATE TABLE "product_variants" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "product_variants_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"product_id" bigint NOT NULL,
	"is_main" boolean DEFAULT false NOT NULL,
	"on_demand" boolean DEFAULT false NOT NULL,
	"internal_sku" varchar(50),
	"external_sku" varchar(50),
	"selling_unit" varchar(30),
	"hsn" varchar(8),
	"gst_bp" integer DEFAULT 1800,
	"mrp_paise" bigint,
	"return_days" integer DEFAULT 0,
	"status" varchar(30) DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "product_variants_id_product_id_key" UNIQUE("id","product_id"),
	CONSTRAINT "product_variants_selling_unit_trimmed" CHECK ("product_variants"."selling_unit" = btrim("product_variants"."selling_unit") AND "product_variants"."selling_unit" <> ''),
	CONSTRAINT "product_variants_external_sku_trimmed" CHECK ("product_variants"."external_sku" = btrim("product_variants"."external_sku") AND "product_variants"."external_sku" <> ''),
	CONSTRAINT "product_variants_internal_sku_trimmed" CHECK ("product_variants"."internal_sku" = btrim("product_variants"."internal_sku") AND "product_variants"."internal_sku" <> ''),
	CONSTRAINT "product_variants_hsn_check" CHECK ("product_variants"."hsn" ~ '^[0-9]{4}([0-9]{2}){0,2}$'),
	CONSTRAINT "product_variants_check" CHECK ("product_variants"."status" <> 'active' OR (
                num_nulls("product_variants"."mrp_paise", "product_variants"."return_days", "product_variants"."selling_unit", "product_variants"."hsn", "product_variants"."gst_bp") = 0
                AND "product_variants"."selling_unit" ~ '[^[:space:]]'
                AND "product_variants"."hsn" ~ '[^[:space:]]'
            )),
	CONSTRAINT "product_variants_gst_bp_check" CHECK ("product_variants"."gst_bp" BETWEEN 0 AND 10000),
	CONSTRAINT "product_variants_mrp_paise_check" CHECK ("product_variants"."mrp_paise" > 0),
	CONSTRAINT "product_variants_return_days_check" CHECK ("product_variants"."return_days" >= 0),
	CONSTRAINT "product_variants_status_check" CHECK ("product_variants"."status" IN ('draft', 'active', 'inactive', 'discontinued', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "laminate_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"type" "laminate_types",
	"dimensions" text,
	"thickness_mm" numeric,
	"colour_family" "colour_family_options",
	"texture" texture_options,
	"colour_name" varchar(100),
	"colour_hex" varchar(7),
	"wood_type" "wood_type_options",
	"veneer_cut" "veneer_cut_options",
	"backing" "backing_options",
	"finish" text,
	"material" "materail_options",
	"use_area" "use_area_options",
	"bend_options" "bend_options",
	"fire_ratings" "fire_ratings_options"[],
	"special_features" "special_feature_options"[],
	"is_standards" "is_standard_options"[],
	"warranty_months" integer,
	"complete" boolean GENERATED ALWAYS AS (type IS NOT NULL AND num_nulls(dimensions, thickness_mm, colour_family) = 0 AND (texture IS NOT NULL OR type NOT IN ('Veneer', 'Laminates (HPL)', 'PVC Laminates', 'Inner Laminates', 'Printed Laminates'))
                AND (finish IS NOT NULL OR type NOT IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates'))
                AND (material IS NOT NULL OR type NOT IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates'))) STORED NOT NULL,
	CONSTRAINT "laminate_attributes_kind_id_check" CHECK ("laminate_attributes"."kind_id" = 1),
	CONSTRAINT "laminate_attributes_thickness_mm_check" CHECK ("laminate_attributes"."thickness_mm" > 0),
	CONSTRAINT "laminate_attributes_warranty_months_check" CHECK ("laminate_attributes"."warranty_months" > 0),
	CONSTRAINT "laminate_attributes_colour_hex_check" CHECK ("laminate_attributes"."colour_hex" ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "laminate_attributes_colour_name_trimmed" CHECK ("laminate_attributes"."colour_name" = btrim("laminate_attributes"."colour_name") AND "laminate_attributes"."colour_name" <> ''),
	CONSTRAINT "laminate_attributes_backing_used" CHECK ("laminate_attributes"."backing" IS NULL OR "laminate_attributes"."type" IN ('Veneer')),
	CONSTRAINT "laminate_attributes_wood_type_used" CHECK ("laminate_attributes"."wood_type" IS NULL OR "laminate_attributes"."type" IN ('Veneer')),
	CONSTRAINT "laminate_attributes_veneer_cut_used" CHECK ("laminate_attributes"."veneer_cut" IS NULL OR "laminate_attributes"."type" IN ('Veneer')),
	CONSTRAINT "laminate_attributes_texture_used" CHECK ("laminate_attributes"."texture" IS NULL OR "laminate_attributes"."type" IN ('Veneer', 'Laminates (HPL)', 'PVC Laminates', 'Inner Laminates', 'Printed Laminates')),
	CONSTRAINT "laminate_attributes_finish_used" CHECK ("laminate_attributes"."finish" IS NULL OR "laminate_attributes"."type" IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates')),
	CONSTRAINT "laminate_attributes_material_used" CHECK ("laminate_attributes"."material" IS NULL OR "laminate_attributes"."type" IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates')),
	CONSTRAINT "laminate_attributes_use_area_used" CHECK ("laminate_attributes"."use_area" IS NULL OR "laminate_attributes"."type" IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates')),
	CONSTRAINT "laminate_attributes_fire_ratings_used" CHECK ("laminate_attributes"."fire_ratings" IS NULL OR "laminate_attributes"."type" IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates')),
	CONSTRAINT "laminate_attributes_special_features_used" CHECK ("laminate_attributes"."special_features" IS NULL OR "laminate_attributes"."type" IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates')),
	CONSTRAINT "laminate_attributes_is_standards_used" CHECK ("laminate_attributes"."is_standards" IS NULL OR "laminate_attributes"."type" IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates')),
	CONSTRAINT "laminate_attributes_warranty_months_used" CHECK ("laminate_attributes"."warranty_months" IS NULL OR "laminate_attributes"."type" IN ('Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates'))
);
--> statement-breakpoint
CREATE TABLE "edge_band_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 2 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"width_mm" numeric,
	"thickness_mm" numeric,
	"roll_length_mm" numeric,
	"finish" text,
	"colour_family" "colour_family_options",
	"texture" texture_options,
	"material" "materail_options",
	"pre_glued" boolean,
	"colour_name" varchar(100),
	"colour_hex" varchar(7),
	"complete" boolean GENERATED ALWAYS AS (num_nulls(width_mm, thickness_mm, roll_length_mm, finish, colour_family, texture, material, pre_glued) = 0) STORED NOT NULL,
	CONSTRAINT "edge_band_attributes_kind_id_check" CHECK ("edge_band_attributes"."kind_id" = 2),
	CONSTRAINT "edge_band_attributes_width_mm_check" CHECK ("edge_band_attributes"."width_mm" > 0),
	CONSTRAINT "edge_band_attributes_thickness_mm_check" CHECK ("edge_band_attributes"."thickness_mm" > 0),
	CONSTRAINT "edge_band_attributes_roll_length_mm_check" CHECK ("edge_band_attributes"."roll_length_mm" > 0),
	CONSTRAINT "edge_band_attributes_colour_hex_check" CHECK ("edge_band_attributes"."colour_hex" ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "edge_band_attributes_colour_name_trimmed" CHECK ("edge_band_attributes"."colour_name" = btrim("edge_band_attributes"."colour_name") AND "edge_band_attributes"."colour_name" <> '')
);
--> statement-breakpoint
CREATE TABLE "louver_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 3 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"type" "louver_types",
	"dimensions" text,
	"thickness_mm" numeric,
	"finish" text,
	"colour_family" "colour_family_options",
	"texture" texture_options,
	"pieces_per_pack" numeric,
	"colour_name" varchar(100),
	"colour_hex" varchar(7),
	"design" "profile_options",
	"bend_options" "bend_options",
	"use_area" "use_area_options",
	"water_resistance" "water_resistance_options",
	"coverage_mm2" numeric,
	"material" "materail_options",
	"complete" boolean GENERATED ALWAYS AS (type IS NOT NULL AND num_nulls(dimensions, thickness_mm, finish, colour_family, pieces_per_pack) = 0
                AND (texture IS NOT NULL OR type NOT IN ('Charcoal Louvers', 'Fluted Laminates', 'Fluted PVC', 'WPC Louvers'))) STORED NOT NULL,
	CONSTRAINT "louver_attributes_kind_id_check" CHECK ("louver_attributes"."kind_id" = 3),
	CONSTRAINT "louver_attributes_thickness_mm_check" CHECK ("louver_attributes"."thickness_mm" > 0),
	CONSTRAINT "louver_attributes_pieces_per_pack_check" CHECK ("louver_attributes"."pieces_per_pack" > 0),
	CONSTRAINT "louver_attributes_coverage_mm2_check" CHECK ("louver_attributes"."coverage_mm2" > 0),
	CONSTRAINT "louver_attributes_colour_hex_check" CHECK ("louver_attributes"."colour_hex" ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "louver_attributes_colour_name_trimmed" CHECK ("louver_attributes"."colour_name" = btrim("louver_attributes"."colour_name") AND "louver_attributes"."colour_name" <> ''),
	CONSTRAINT "louver_attributes_texture_used" CHECK ("louver_attributes"."texture" IS NULL OR "louver_attributes"."type" IN ('Charcoal Louvers', 'Fluted Laminates', 'Fluted PVC', 'WPC Louvers')),
	CONSTRAINT "louver_attributes_material_used" CHECK ("louver_attributes"."material" IS NULL OR "louver_attributes"."type" IN ('Flexi Louvers'))
);
--> statement-breakpoint
CREATE TABLE "panel_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 4 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"type" "panel_types",
	"dimensions" text,
	"thickness_mm" numeric,
	"finish" text,
	"colour_family" "colour_family_options",
	"texture" texture_options,
	"colour_name" varchar(100),
	"colour_hex" varchar(7),
	"use_area" "use_area_options",
	"fire_ratings" "fire_ratings_options"[],
	"water_resistance" "water_resistance_options",
	"backing" "backing_options",
	"pieces_per_pack" numeric,
	"material" "materail_options",
	"coverage_mm2" numeric,
	"bend_options" "bend_options",
	"decorated_sides" "decorated_sides_options",
	"special_features" "special_feature_options"[],
	"is_standards" "is_standard_options"[],
	"warranty_months" integer,
	"complete" boolean GENERATED ALWAYS AS (type IS NOT NULL AND num_nulls(dimensions, thickness_mm, colour_family) = 0
					AND (finish IS NOT NULL OR type NOT IN ('Charcoal Paneling', 'Textured PVC', '3D MDF', 'Mosaics', 'Clads'))
					AND (texture IS NOT NULL OR type NOT IN ('Charcoal Paneling', 'Textured PVC', 'Stone Veneers', 'PU Stone', 'Clay Sheet', '3D MDF', 'Clads'))
					AND (backing IS NOT NULL OR type NOT IN ('Stone Veneers'))
					AND (pieces_per_pack IS NOT NULL OR type NOT IN ('Mosaics'))
					AND (decorated_sides IS NOT NULL OR type NOT IN ('Clads'))) STORED NOT NULL,
	CONSTRAINT "panel_attributes_kind_id_check" CHECK ("panel_attributes"."kind_id" = 4),
	CONSTRAINT "panel_attributes_thickness_mm_check" CHECK ("panel_attributes"."thickness_mm" > 0),
	CONSTRAINT "panel_attributes_pieces_per_pack_check" CHECK ("panel_attributes"."pieces_per_pack" > 0),
	CONSTRAINT "panel_attributes_coverage_mm2_check" CHECK ("panel_attributes"."coverage_mm2" > 0),
	CONSTRAINT "panel_attributes_warranty_months_check" CHECK ("panel_attributes"."warranty_months" > 0),
	CONSTRAINT "panel_attributes_colour_hex_check" CHECK ("panel_attributes"."colour_hex" ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "panel_attributes_colour_name_trimmed" CHECK ("panel_attributes"."colour_name" = btrim("panel_attributes"."colour_name") AND "panel_attributes"."colour_name" <> ''),
	CONSTRAINT "panel_attributes_finish_used" CHECK ("panel_attributes"."finish" IS NULL OR "panel_attributes"."type" IN ('Charcoal Paneling', 'Textured PVC', '3D MDF', 'Mosaics', 'Clads')),
	CONSTRAINT "panel_attributes_texture_used" CHECK ("panel_attributes"."texture" IS NULL OR "panel_attributes"."type" IN ('Charcoal Paneling', 'Textured PVC', 'Stone Veneers', 'PU Stone', 'Clay Sheet', '3D MDF', 'Clads')),
	CONSTRAINT "panel_attributes_fire_ratings_used" CHECK ("panel_attributes"."fire_ratings" IS NULL OR "panel_attributes"."type" IN ('Charcoal Paneling', 'Textured PVC', 'Stone Veneers', 'PU Stone', 'Clay Sheet', '3D MDF', 'Clads')),
	CONSTRAINT "panel_attributes_water_resistance_used" CHECK ("panel_attributes"."water_resistance" IS NULL OR "panel_attributes"."type" IN ('Charcoal Paneling', 'Textured PVC', 'Stone Veneers', 'PU Stone', 'Clay Sheet', '3D MDF', 'Clads')),
	CONSTRAINT "panel_attributes_backing_used" CHECK ("panel_attributes"."backing" IS NULL OR "panel_attributes"."type" IN ('Stone Veneers')),
	CONSTRAINT "panel_attributes_pieces_per_pack_used" CHECK ("panel_attributes"."pieces_per_pack" IS NULL OR "panel_attributes"."type" IN ('Mosaics')),
	CONSTRAINT "panel_attributes_coverage_mm2_used" CHECK ("panel_attributes"."coverage_mm2" IS NULL OR "panel_attributes"."type" IN ('Mosaics')),
	CONSTRAINT "panel_attributes_material_used" CHECK ("panel_attributes"."material" IS NULL OR "panel_attributes"."type" IN ('Mosaics', 'Clads')),
	CONSTRAINT "panel_attributes_decorated_sides_used" CHECK ("panel_attributes"."decorated_sides" IS NULL OR "panel_attributes"."type" IN ('Clads')),
	CONSTRAINT "panel_attributes_special_features_used" CHECK ("panel_attributes"."special_features" IS NULL OR "panel_attributes"."type" IN ('Clads')),
	CONSTRAINT "panel_attributes_is_standards_used" CHECK ("panel_attributes"."is_standards" IS NULL OR "panel_attributes"."type" IN ('Clads')),
	CONSTRAINT "panel_attributes_warranty_months_used" CHECK ("panel_attributes"."warranty_months" IS NULL OR "panel_attributes"."type" IN ('Clads'))
);
--> statement-breakpoint
CREATE TABLE "ply_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 5 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"type" "ply_types",
	"dimensions" text,
	"thickness_mm" numeric,
	"grade" "grade_options",
	"material" "materail_options",
	"core" "core_options",
	"face_veneer" "face_veneer_options",
	"appearance_grade" "appearance_grade_options",
	"bending_class" "bending_class_options",
	"use_area" "use_area_options",
	"fire_ratings" "fire_ratings_options"[],
	"is_standards" "is_standard_options"[],
	"emission_class" "emission_class_options",
	"warranty_months" integer,
	"decorated_sides" "decorated_sides_options",
	"density_kg_m3" numeric,
	"complete" boolean GENERATED ALWAYS AS (type IS NOT NULL AND num_nulls(dimensions, thickness_mm) = 0
					AND (grade IS NOT NULL OR type NOT IN ('Plywood', 'MDF Board'))
					AND (decorated_sides IS NOT NULL OR type NOT IN ('MDF Board', 'HDHMR'))) STORED NOT NULL,
	CONSTRAINT "ply_attributes_kind_id_check" CHECK ("ply_attributes"."kind_id" = 5),
	CONSTRAINT "ply_attributes_thickness_mm_check" CHECK ("ply_attributes"."thickness_mm" > 0),
	CONSTRAINT "ply_attributes_density_kg_m3_check" CHECK ("ply_attributes"."density_kg_m3" > 0),
	CONSTRAINT "ply_attributes_warranty_months_check" CHECK ("ply_attributes"."warranty_months" > 0),
	CONSTRAINT "ply_attributes_appearance_grade_used" CHECK ("ply_attributes"."appearance_grade" IS NULL OR "ply_attributes"."type" IN ('Plywood')),
	CONSTRAINT "ply_attributes_bending_class_used" CHECK ("ply_attributes"."bending_class" IS NULL OR "ply_attributes"."type" IN ('Plywood', 'BWP Ply', 'Marine Board', 'Marine Ply')),
	CONSTRAINT "ply_attributes_core_used" CHECK ("ply_attributes"."core" IS NULL OR "ply_attributes"."type" IN ('Plywood', 'BWP Ply', 'Marine Board', 'Marine Ply')),
	CONSTRAINT "ply_attributes_face_veneer_used" CHECK ("ply_attributes"."face_veneer" IS NULL OR "ply_attributes"."type" IN ('Plywood', 'BWP Ply', 'Marine Board', 'Marine Ply')),
	CONSTRAINT "ply_attributes_material_used" CHECK ("ply_attributes"."material" IS NULL OR "ply_attributes"."type" IN ('Plywood', 'BWP Ply', 'Marine Board', 'Marine Ply')),
	CONSTRAINT "ply_attributes_decorated_sides_used" CHECK ("ply_attributes"."decorated_sides" IS NULL OR "ply_attributes"."type" IN ('MDF Board', 'HDHMR')),
	CONSTRAINT "ply_attributes_density_kg_m3_used" CHECK ("ply_attributes"."density_kg_m3" IS NULL OR "ply_attributes"."type" IN ('MDF Board', 'HDHMR')),
	CONSTRAINT "ply_attributes_grade_used" CHECK ("ply_attributes"."grade" IS NULL OR "ply_attributes"."type" IN ('Plywood', 'MDF Board'))
);
--> statement-breakpoint
CREATE TABLE "hardware_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 6 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"size" "size_options",
	"finish" text,
	"pieces_per_pack" numeric,
	"hardware_type" "hardware_type_optoins",
	"material" "materail_options",
	"load_capacity_g" numeric,
	"opening_angle_deg" numeric,
	"overlay" "overlay_options",
	"soft_close" boolean,
	"warranty_months" integer,
	"complete" boolean GENERATED ALWAYS AS (num_nulls(size, finish, pieces_per_pack) = 0) STORED NOT NULL,
	CONSTRAINT "hardware_attributes_kind_id_check" CHECK ("hardware_attributes"."kind_id" = 6),
	CONSTRAINT "hardware_attributes_pieces_per_pack_check" CHECK ("hardware_attributes"."pieces_per_pack" > 0),
	CONSTRAINT "hardware_attributes_load_capacity_g_check" CHECK ("hardware_attributes"."load_capacity_g" > 0),
	CONSTRAINT "hardware_attributes_opening_angle_deg_check" CHECK ("hardware_attributes"."opening_angle_deg" > 0),
	CONSTRAINT "hardware_attributes_warranty_months_check" CHECK ("hardware_attributes"."warranty_months" > 0)
);
--> statement-breakpoint
CREATE TABLE "moulding_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 7 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dimensions" text,
	"thickness_mm" numeric,
	"finish" text,
	"material" "materail_options",
	"texture" texture_options,
	"profile_shape" "profile_shape_options",
	"profile_use" "profile_use_options",
	"use_area" "use_area_options",
	"complete" boolean GENERATED ALWAYS AS (num_nulls(dimensions, thickness_mm, finish) = 0) STORED NOT NULL,
	CONSTRAINT "moulding_attributes_kind_id_check" CHECK ("moulding_attributes"."kind_id" = 7),
	CONSTRAINT "moulding_attributes_thickness_mm_check" CHECK ("moulding_attributes"."thickness_mm" > 0)
);
--> statement-breakpoint
CREATE TABLE "adhesive_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 8 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"pack_size" "pack_size_options",
	"adhesive_type" "adhesive_type_options",
	"water_resistance" "water_resistance_options",
	"coverage_mm2" numeric,
	"shelf_life_months" numeric,
	"is_standards" "is_standard_options"[],
	"complete" boolean GENERATED ALWAYS AS (pack_size IS NOT NULL) STORED NOT NULL,
	CONSTRAINT "adhesive_attributes_kind_id_check" CHECK ("adhesive_attributes"."kind_id" = 8),
	CONSTRAINT "adhesive_attributes_coverage_mm2_check" CHECK ("adhesive_attributes"."coverage_mm2" > 0),
	CONSTRAINT "adhesive_attributes_shelf_life_months_check" CHECK ("adhesive_attributes"."shelf_life_months" > 0)
);
--> statement-breakpoint
CREATE TABLE "flooring_attributes" (
	"variant_id" bigint PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL,
	"kind_id" smallint DEFAULT 9 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dimensions" text,
	"thickness_mm" numeric,
	"finish" text,
	"colour_family" "colour_family_options",
	"texture" texture_options,
	"wear_layer_mm" numeric,
	"pieces_per_pack" numeric,
	"colour_name" varchar(100),
	"colour_hex" varchar(7),
	"underlay" "underlay_options",
	"lock_type" "lock_type_options",
	"coverage_mm2" numeric,
	"warranty_months" integer,
	"complete" boolean GENERATED ALWAYS AS (num_nulls(dimensions, thickness_mm, finish, colour_family, texture, wear_layer_mm, pieces_per_pack) = 0) STORED NOT NULL,
	CONSTRAINT "flooring_attributes_kind_id_check" CHECK ("flooring_attributes"."kind_id" = 9),
	CONSTRAINT "flooring_attributes_thickness_mm_check" CHECK ("flooring_attributes"."thickness_mm" > 0),
	CONSTRAINT "flooring_attributes_wear_layer_mm_check" CHECK ("flooring_attributes"."wear_layer_mm" > 0),
	CONSTRAINT "flooring_attributes_pieces_per_pack_check" CHECK ("flooring_attributes"."pieces_per_pack" > 0),
	CONSTRAINT "flooring_attributes_coverage_mm2_check" CHECK ("flooring_attributes"."coverage_mm2" > 0),
	CONSTRAINT "flooring_attributes_warranty_months_check" CHECK ("flooring_attributes"."warranty_months" > 0),
	CONSTRAINT "flooring_attributes_colour_hex_check" CHECK ("flooring_attributes"."colour_hex" ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "flooring_attributes_colour_name_trimmed" CHECK ("flooring_attributes"."colour_name" = btrim("flooring_attributes"."colour_name") AND "flooring_attributes"."colour_name" <> '')
);
--> statement-breakpoint
CREATE TABLE "product_recommendations" (
	"product_id" bigint NOT NULL,
	"product_kind_id" smallint NOT NULL,
	"recommended_id" bigint NOT NULL,
	"recommended_kind_id" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_recommendations_pkey" PRIMARY KEY("product_id","recommended_id"),
	CONSTRAINT "product_recommendations_product_kind_id_check" CHECK ("product_recommendations"."product_kind_id" NOT IN (2, 8)),
	CONSTRAINT "product_recommendations_recommended_kind_id_check" CHECK ("product_recommendations"."recommended_kind_id" IN (2, 8))
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"relative_path" varchar(1024) NOT NULL,
	"mime" varchar(255) NOT NULL,
	"bytes" bigint NOT NULL,
	"status" varchar(30) DEFAULT 'uploaded' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "files_mime_trimmed" CHECK ("files"."mime" = btrim("files"."mime") AND "files"."mime" <> ''),
	CONSTRAINT "files_relative_path_trimmed" CHECK ("files"."relative_path" = btrim("files"."relative_path") AND "files"."relative_path" <> ''),
	CONSTRAINT "files_bytes_check" CHECK ("files"."bytes" > 0),
	CONSTRAINT "files_status_check" CHECK ("files"."status" IN ('uploaded', 'processing', 'ready', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "variant_media" (
	"variant_id" bigint NOT NULL,
	"file_id" uuid NOT NULL,
	"purpose" varchar(30) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "variant_media_pkey" PRIMARY KEY("variant_id","file_id","purpose"),
	CONSTRAINT "variant_media_purpose_check" CHECK ("variant_media"."purpose" IN ('thumbnail', 'main', 'swatch', 'render', 'info', 'gallery'))
);
--> statement-breakpoint
CREATE TABLE "distributors" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "distributors_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(100) NOT NULL,
	"company_name" varchar(200),
	"email" varchar(254),
	"sales_contact" varchar(20),
	"warehouse_contact" varchar(20),
	"address_line_1" varchar(200) NOT NULL,
	"address_line_2" varchar(200),
	"city" varchar(100) NOT NULL,
	"state_code" varchar(2),
	"country" varchar(60) NOT NULL,
	"postal_code" varchar(10) NOT NULL,
	"whatsapp" varchar(20) NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "distributors_address_check" CHECK (num_nonnulls("distributors"."address_line_1", "distributors"."address_line_2", "distributors"."city", "distributors"."state_code", "distributors"."country", "distributors"."postal_code") = 0
		OR (num_nulls("distributors"."address_line_1", "distributors"."city", "distributors"."country", "distributors"."postal_code") = 0
			AND CASE WHEN "distributors"."country" = 'India'
				THEN "distributors"."state_code" IS NOT NULL AND "distributors"."postal_code" ~ '^[1-9][0-9]{5}$'
				ELSE "distributors"."state_code" IS NULL END)),
	CONSTRAINT "distributors_address_line_1_check" CHECK ("distributors"."address_line_1" ~ '\S'),
	CONSTRAINT "distributors_address_line_2_check" CHECK ("distributors"."address_line_2" ~ '\S'),
	CONSTRAINT "distributors_city_trimmed" CHECK ("distributors"."city" = btrim("distributors"."city") AND "distributors"."city" <> ''),
	CONSTRAINT "distributors_country_trimmed" CHECK ("distributors"."country" = btrim("distributors"."country") AND "distributors"."country" <> ''),
	CONSTRAINT "distributors_postal_code_trimmed" CHECK ("distributors"."postal_code" = btrim("distributors"."postal_code") AND "distributors"."postal_code" <> ''),
	CONSTRAINT "distributors_name_trimmed" CHECK ("distributors"."name" = btrim("distributors"."name") AND "distributors"."name" <> ''),
	CONSTRAINT "distributors_company_name_trimmed" CHECK ("distributors"."company_name" = btrim("distributors"."company_name") AND "distributors"."company_name" <> ''),
	CONSTRAINT "distributors_sales_contact_check" CHECK ("distributors"."sales_contact" ~ '^[+][1-9][0-9]{6,14}$'),
	CONSTRAINT "distributors_warehouse_contact_check" CHECK ("distributors"."warehouse_contact" ~ '^[+][1-9][0-9]{6,14}$'),
	CONSTRAINT "distributors_whatsapp_check" CHECK ("distributors"."whatsapp" ~ '^\+91[6-9][0-9]{9}$'),
	CONSTRAINT "distributors_email_check" CHECK ("distributors"."email" ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);
--> statement-breakpoint
CREATE TABLE "distributor_brands" (
	"brand_id" bigint NOT NULL,
	"distributor_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "distributor_brands_pkey" PRIMARY KEY("brand_id","distributor_id")
);
--> statement-breakpoint
CREATE TABLE "distributor_rates_dlp" (
	"variant_id" bigint NOT NULL,
	"product_id" bigint NOT NULL,
	"distributor_id" bigint NOT NULL,
	"dlp_paise" bigint NOT NULL,
	"supplier_code" varchar(50),
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "distributor_rates_dlp_pkey" PRIMARY KEY("variant_id","distributor_id"),
	CONSTRAINT "distributor_rates_dlp_supplier_code_trimmed" CHECK ("distributor_rates_dlp"."supplier_code" = btrim("distributor_rates_dlp"."supplier_code") AND "distributor_rates_dlp"."supplier_code" <> ''),
	CONSTRAINT "distributor_rates_dlp_dlp_paise_check" CHECK ("distributor_rates_dlp"."dlp_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "price_sheets" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "price_sheets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" varchar(100) NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_sheets_name_trimmed" CHECK ("price_sheets"."name" = btrim("price_sheets"."name") AND "price_sheets"."name" <> '')
);
--> statement-breakpoint
CREATE TABLE "price_sheet_versions" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "price_sheet_versions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"sheet_id" bigint NOT NULL,
	"version" integer NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"published_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_sheet_versions_sheet_id_version_key" UNIQUE("sheet_id","version"),
	CONSTRAINT "price_sheet_versions_id_sheet_id_key" UNIQUE("id","sheet_id"),
	CONSTRAINT "price_sheet_versions_check" CHECK ("price_sheet_versions"."status" NOT IN ('published', 'superseded') OR ("price_sheet_versions"."published_at" IS NOT NULL AND "price_sheet_versions"."published_by" IS NOT NULL)),
	CONSTRAINT "price_sheet_versions_status_check" CHECK ("price_sheet_versions"."status" IN ('draft', 'published', 'superseded', 'discarded'))
);
--> statement-breakpoint
CREATE TABLE "price_sheet_brand_distributors" (
	"version_id" bigint NOT NULL,
	"sheet_id" bigint NOT NULL,
	"brand_id" bigint NOT NULL,
	"distributor_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_sheet_brand_distributors_pkey" PRIMARY KEY("brand_id","version_id")
);
--> statement-breakpoint
CREATE TABLE "price_rules" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "price_rules_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"version_id" bigint NOT NULL,
	"attribute_table" varchar(70) NOT NULL,
	"attribute_column" varchar(70) NOT NULL,
	"operator" varchar(30) NOT NULL,
	"match_value" jsonb NOT NULL,
	"case_sensitive" boolean DEFAULT false NOT NULL,
	"fixed_paise" bigint,
	"dlp_bp" integer,
	"margin_bp" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_rules_attribute_table_check" CHECK ("price_rules"."attribute_table" ~ '^[a-z_]+$'),
	CONSTRAINT "price_rules_attribute_column_check" CHECK ("price_rules"."attribute_column" ~ '^[a-z_]+$'),
	CONSTRAINT "price_rules_operator_trimmed" CHECK ("price_rules"."operator" = btrim("price_rules"."operator") AND "price_rules"."operator" <> ''),
	CONSTRAINT "price_rules_check" CHECK (num_nonnulls("price_rules"."fixed_paise", "price_rules"."dlp_bp", "price_rules"."margin_bp") = 1),
	CONSTRAINT "price_rules_dlp_bp_check" CHECK ("price_rules"."dlp_bp" >= 0),
	CONSTRAINT "price_rules_fixed_paise_check" CHECK ("price_rules"."fixed_paise" >= 0),
	CONSTRAINT "price_rules_margin_bp_check" CHECK ("price_rules"."margin_bp" BETWEEN 0 AND 10000)
);
--> statement-breakpoint
CREATE TABLE "price_sheet_items" (
	"version_id" bigint NOT NULL,
	"variant_id" bigint NOT NULL,
	"excluded" boolean DEFAULT false NOT NULL,
	"manual" boolean DEFAULT false NOT NULL,
	"rule_id" bigint,
	"distributor_id" bigint,
	"dlp_paise" bigint,
	"markup_paise" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_sheet_items_pkey" PRIMARY KEY("version_id","variant_id"),
	CONSTRAINT "price_sheet_items_dlp_paise_check" CHECK ("price_sheet_items"."dlp_paise" > 0),
	CONSTRAINT "price_sheet_items_markup_paise_check" CHECK ("price_sheet_items"."markup_paise" >= 0)
);
--> statement-breakpoint
CREATE TABLE "price_sheet_assignments" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "price_sheet_assignments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"partner_id" uuid NOT NULL,
	"sheet_id" bigint NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_sheet_assignments_check" CHECK ("price_sheet_assignments"."ended_at" >= "price_sheet_assignments"."started_at")
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partner_id" uuid,
	"name" varchar(100) NOT NULL,
	"mobile" varchar(13),
	"address_line_1" varchar(200),
	"address_line_2" varchar(200),
	"city" varchar(100),
	"state_code" varchar(2),
	"country" varchar(60),
	"postal_code" varchar(10),
	"gstin" varchar(15),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "one_customer_mobile" UNIQUE NULLS NOT DISTINCT("partner_id","mobile"),
	CONSTRAINT "customers_address_check" CHECK (num_nonnulls("customers"."address_line_1", "customers"."address_line_2", "customers"."city", "customers"."state_code", "customers"."country", "customers"."postal_code") = 0
		OR (num_nulls("customers"."address_line_1", "customers"."city", "customers"."country", "customers"."postal_code") = 0
			AND CASE WHEN "customers"."country" = 'India'
				THEN "customers"."state_code" IS NOT NULL AND "customers"."postal_code" ~ '^[1-9][0-9]{5}$'
				ELSE "customers"."state_code" IS NULL END)),
	CONSTRAINT "customers_address_line_1_check" CHECK ("customers"."address_line_1" ~ '\S'),
	CONSTRAINT "customers_address_line_2_check" CHECK ("customers"."address_line_2" ~ '\S'),
	CONSTRAINT "customers_city_trimmed" CHECK ("customers"."city" = btrim("customers"."city") AND "customers"."city" <> ''),
	CONSTRAINT "customers_country_trimmed" CHECK ("customers"."country" = btrim("customers"."country") AND "customers"."country" <> ''),
	CONSTRAINT "customers_postal_code_trimmed" CHECK ("customers"."postal_code" = btrim("customers"."postal_code") AND "customers"."postal_code" <> ''),
	CONSTRAINT "customers_name_trimmed" CHECK ("customers"."name" = btrim("customers"."name") AND "customers"."name" <> ''),
	CONSTRAINT "customers_gstin_check" CHECK ("customers"."gstin" ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
	CONSTRAINT "customers_mobile_check" CHECK ("customers"."mobile" ~ '^\+91[6-9][0-9]{9}$')
);
--> statement-breakpoint
CREATE TABLE "requirements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partner_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"status" varchar(30) DEFAULT 'editable' NOT NULL,
	"customer_id" uuid,
	"target_bp" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "requirements_slot_check" CHECK ("requirements"."slot" BETWEEN 1 AND 5),
	CONSTRAINT "requirements_status_check" CHECK ("requirements"."status" IN ('editable', 'checking', 'ready', 'locked', 'in_review', 'ordered', 'closed')),
	CONSTRAINT "requirements_target_bp_check" CHECK ("requirements"."target_bp" BETWEEN 0 AND 10000)
);
--> statement-breakpoint
CREATE TABLE "requirement_items" (
	"requirement_id" uuid NOT NULL,
	"variant_id" bigint NOT NULL,
	"qty" integer NOT NULL,
	"price_paise" bigint,
	"soft_ok_price" bigint,
	"soft_ok_floor" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "requirement_items_pkey" PRIMARY KEY("requirement_id","variant_id"),
	CONSTRAINT "requirement_items_price_paise_check" CHECK ("requirement_items"."price_paise" > 0),
	CONSTRAINT "requirement_items_qty_check" CHECK ("requirement_items"."qty" > 0)
);
--> statement-breakpoint
CREATE TABLE "requirement_line_overrides" (
	"requirement_id" uuid NOT NULL,
	"variant_id" bigint NOT NULL,
	"distributor_id" bigint NOT NULL,
	"dealer_paise" bigint NOT NULL,
	"reason" varchar(500) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "requirement_line_overrides_pkey" PRIMARY KEY("requirement_id","variant_id"),
	CONSTRAINT "requirement_line_overrides_dealer_paise_check" CHECK ("requirement_line_overrides"."dealer_paise" > 0),
	CONSTRAINT "requirement_line_overrides_reason_check" CHECK ("requirement_line_overrides"."reason" ~ '\S')
);
--> statement-breakpoint
CREATE TABLE "stock_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requirement_id" uuid NOT NULL,
	"status" varchar(30) DEFAULT 'waiting' NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"answered_at" timestamp with time zone,
	"valid_until" timestamp with time zone,
	"accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stock_checks_check" CHECK ("stock_checks"."valid_until" = "stock_checks"."answered_at" + INTERVAL '30 minutes'),
	CONSTRAINT "stock_checks_check1" CHECK ("stock_checks"."accepted_at" IS NULL OR ("stock_checks"."answered_at" IS NOT NULL AND "stock_checks"."accepted_at" >= "stock_checks"."answered_at")),
	CONSTRAINT "stock_checks_status_check" CHECK ("stock_checks"."status" IN ('waiting', 'answered', 'void'))
);
--> statement-breakpoint
CREATE TABLE "stock_check_lines" (
	"check_id" uuid NOT NULL,
	"variant_id" bigint NOT NULL,
	"distributor_id" bigint NOT NULL,
	"requested_qty" integer NOT NULL,
	"asked_at" timestamp with time zone NOT NULL,
	"available_qty" integer,
	"expected_on" date,
	"comment" varchar(500),
	"answered_by" uuid,
	"answered_at" timestamp with time zone,
	"accepted_qty" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stock_check_lines_pkey" PRIMARY KEY("check_id","variant_id"),
	CONSTRAINT "stock_check_lines_comment_check" CHECK ("stock_check_lines"."comment" ~ '\S'),
	CONSTRAINT "stock_check_lines_check" CHECK ("stock_check_lines"."available_qty" BETWEEN 0 AND "stock_check_lines"."requested_qty"),
	CONSTRAINT "stock_check_lines_check1" CHECK ("stock_check_lines"."accepted_qty" BETWEEN 0 AND "stock_check_lines"."requested_qty"),
	CONSTRAINT "stock_check_lines_check2" CHECK ("stock_check_lines"."available_qty" >= "stock_check_lines"."requested_qty" OR "stock_check_lines"."expected_on" IS NOT NULL),
	CONSTRAINT "stock_check_lines_requested_qty_check" CHECK ("stock_check_lines"."requested_qty" > 0)
);
--> statement-breakpoint
CREATE TABLE "proformas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" bigint GENERATED ALWAYS AS IDENTITY (sequence name "proformas_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"requirement_id" uuid NOT NULL,
	"stock_check_id" uuid NOT NULL,
	"partner_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"customer_copy" jsonb NOT NULL,
	"status" varchar(30) DEFAULT 'open' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"mrp_total" bigint NOT NULL,
	"dealer_total" bigint NOT NULL,
	"total_paise" bigint NOT NULL,
	"cancel_reason" varchar(500),
	"extend_reason" varchar(500),
	"stock_override_by" uuid,
	"stock_override_reason" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proformas_number_unique" UNIQUE("number"),
	CONSTRAINT "proformas_cancel_reason_check" CHECK ("proformas"."cancel_reason" ~ '\S'),
	CONSTRAINT "proformas_extend_reason_check" CHECK ("proformas"."extend_reason" ~ '\S'),
	CONSTRAINT "proformas_stock_override_reason_check" CHECK ("proformas"."stock_override_reason" ~ '\S'),
	CONSTRAINT "proformas_check" CHECK ("proformas"."total_paise" BETWEEN "proformas"."dealer_total" AND "proformas"."mrp_total"),
	CONSTRAINT "proformas_check1" CHECK (num_nonnulls("proformas"."stock_override_by", "proformas"."stock_override_reason") in (0, 2)),
	CONSTRAINT "proformas_status_check" CHECK ("proformas"."status" IN ('open', 'cancelled', 'expired', 'payment_marked', 'in_review', 'paid', 'closed'))
);
--> statement-breakpoint
CREATE TABLE "proforma_lines" (
	"proforma_id" uuid NOT NULL,
	"line_no" integer NOT NULL,
	"variant_id" bigint NOT NULL,
	"variant_copy" jsonb NOT NULL,
	"distributor_id" bigint NOT NULL,
	"qty" integer NOT NULL,
	"mrp_paise" bigint NOT NULL,
	"dealer_paise" bigint NOT NULL,
	"dlp_paise" bigint NOT NULL,
	"price_paise" bigint NOT NULL,
	"return_days" integer NOT NULL,
	"gst_bp" integer NOT NULL,
	"hsn" varchar(8) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proforma_lines_pkey" PRIMARY KEY("proforma_id","line_no"),
	CONSTRAINT "proforma_lines_hsn_check" CHECK ("proforma_lines"."hsn" ~ '^[0-9]{4}([0-9]{2}){0,2}$'),
	CONSTRAINT "proforma_lines_check" CHECK ("proforma_lines"."dlp_paise" <= "proforma_lines"."dealer_paise" AND "proforma_lines"."dealer_paise" <= "proforma_lines"."price_paise" AND "proforma_lines"."price_paise" <= "proforma_lines"."mrp_paise"),
	CONSTRAINT "proforma_lines_qty_check" CHECK ("proforma_lines"."qty" > 0)
);
--> statement-breakpoint
CREATE TABLE "direct_docs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" bigint GENERATED ALWAYS AS IDENTITY (sequence name "direct_docs_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kind" varchar(30) NOT NULL,
	"status" varchar(30) DEFAULT 'draft' NOT NULL,
	"customer_id" uuid NOT NULL,
	"customer_copy" jsonb,
	"revises" uuid,
	"quotation_id" uuid,
	"stock_note" varchar(500),
	"total_paise" bigint,
	"fixed_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "direct_docs_number_unique" UNIQUE("number"),
	CONSTRAINT "direct_docs_stock_note_check" CHECK ("direct_docs"."stock_note" ~ '\S'),
	CONSTRAINT "direct_docs_check" CHECK (("direct_docs"."kind" = 'quotation' AND "direct_docs"."status" IN ('draft', 'sent', 'accepted', 'expired', 'replaced', 'cancelled'))
				OR ("direct_docs"."kind" = 'sale' AND "direct_docs"."status" IN ('draft', 'ready', 'payment_marked', 'in_review', 'paid', 'closed', 'cancelled'))),
	CONSTRAINT "direct_docs_check1" CHECK ("direct_docs"."status" NOT IN ('sent', 'ready') OR num_nulls("direct_docs"."total_paise", "direct_docs"."fixed_at", "direct_docs"."customer_copy") = 0),
	CONSTRAINT "direct_docs_check2" CHECK ("direct_docs"."status" <> 'sent' OR "direct_docs"."expires_at" IS NOT NULL),
	CONSTRAINT "direct_docs_kind_check" CHECK ("direct_docs"."kind" IN ('quotation', 'sale'))
);
--> statement-breakpoint
CREATE TABLE "direct_lines" (
	"doc_id" uuid NOT NULL,
	"line_no" integer NOT NULL,
	"variant_id" bigint NOT NULL,
	"distributor_id" bigint NOT NULL,
	"qty" integer NOT NULL,
	"price_paise" bigint NOT NULL,
	"mrp_paise" bigint,
	"dlp_paise" bigint,
	"variant_copy" jsonb,
	"return_days" integer,
	"gst_bp" integer,
	"hsn" varchar(8),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "direct_lines_pkey" PRIMARY KEY("doc_id","line_no"),
	CONSTRAINT "direct_lines_hsn_check" CHECK ("direct_lines"."hsn" ~ '^[0-9]{4}([0-9]{2}){0,2}$'),
	CONSTRAINT "direct_lines_check" CHECK ("direct_lines"."dlp_paise" <= "direct_lines"."price_paise" AND "direct_lines"."price_paise" <= "direct_lines"."mrp_paise"),
	CONSTRAINT "direct_lines_price_paise_check" CHECK ("direct_lines"."price_paise" > 0),
	CONSTRAINT "direct_lines_qty_check" CHECK ("direct_lines"."qty" > 0)
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_key" uuid NOT NULL,
	"proforma_id" uuid,
	"direct_id" uuid,
	"amount_paise" bigint NOT NULL,
	"method" varchar(30) NOT NULL,
	"collected_by" varchar(100) DEFAULT 'maple_house' NOT NULL,
	"reference" varchar(50),
	"receipt_file_id" uuid,
	"status" varchar(30) NOT NULL,
	"review_reason" varchar(500),
	"marked_by" uuid NOT NULL,
	"marked_at" timestamp with time zone NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"decision_reason" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_request_key_unique" UNIQUE("request_key"),
	CONSTRAINT "payments_reference_trimmed" CHECK ("payments"."reference" = btrim("payments"."reference") AND "payments"."reference" <> ''),
	CONSTRAINT "payments_review_reason_check" CHECK ("payments"."review_reason" ~ '\S'),
	CONSTRAINT "payments_decision_reason_check" CHECK ("payments"."decision_reason" ~ '\S'),
	CONSTRAINT "payments_amount_paise_check" CHECK ("payments"."amount_paise" > 0),
	CONSTRAINT "payments_check" CHECK (num_nonnulls("payments"."proforma_id", "payments"."direct_id") = 1),
	CONSTRAINT "payments_check1" CHECK ("payments"."status" NOT IN ('verified', 'closed') OR num_nulls("payments"."decided_by", "payments"."decided_at") = 0),
	CONSTRAINT "payments_collected_by_check" CHECK ("payments"."collected_by" IN ('maple_house', 'distributor')),
	CONSTRAINT "payments_method_check" CHECK ("payments"."method" IN ('bank', 'cash')),
	CONSTRAINT "payments_status_check" CHECK ("payments"."status" IN ('marked', 'review', 'verified', 'closed'))
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" bigint GENERATED ALWAYS AS IDENTITY (sequence name "orders_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"proforma_id" uuid,
	"requirement_id" uuid,
	"direct_id" uuid,
	"payment_id" uuid NOT NULL,
	"partner_id" uuid,
	"customer_id" uuid NOT NULL,
	"total_paise" bigint NOT NULL,
	"dealer_total" bigint NOT NULL,
	"earnings_paise" bigint GENERATED ALWAYS AS (total_paise - dealer_total) STORED,
	"status" varchar(30) DEFAULT 'confirmed' NOT NULL,
	"earnings_status" varchar(30) DEFAULT 'provisional' NOT NULL,
	"confirmed_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_number_unique" UNIQUE("number"),
	CONSTRAINT "orders_proforma_id_unique" UNIQUE("proforma_id"),
	CONSTRAINT "orders_requirement_id_unique" UNIQUE("requirement_id"),
	CONSTRAINT "orders_direct_id_unique" UNIQUE("direct_id"),
	CONSTRAINT "orders_payment_id_unique" UNIQUE("payment_id"),
	CONSTRAINT "orders_check" CHECK (num_nonnulls("orders"."proforma_id", "orders"."requirement_id", "orders"."partner_id") = CASE WHEN "orders"."direct_id" IS NULL THEN 3 ELSE 0 END),
	CONSTRAINT "orders_earnings_status_check" CHECK ("orders"."earnings_status" IN ('provisional', 'locked', 'settled')),
	CONSTRAINT "orders_status_check" CHECK ("orders"."status" IN ('confirmed', 'part_dispatched', 'dispatched', 'delivered'))
);
--> statement-breakpoint
CREATE TABLE "order_lines" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "order_lines_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"order_id" uuid NOT NULL,
	"line_no" integer NOT NULL,
	"variant_id" bigint NOT NULL,
	"distributor_id" bigint NOT NULL,
	"qty" integer NOT NULL,
	"return_days" integer NOT NULL,
	"dispatched_qty" integer DEFAULT 0 NOT NULL,
	"delivered_qty" integer DEFAULT 0 NOT NULL,
	"last_delivered_at" timestamp with time zone,
	"paid_paise" bigint NOT NULL,
	"margin_paise" bigint NOT NULL,
	"returned_qty" integer DEFAULT 0 NOT NULL,
	"replacing_qty" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_lines_order_id_id_key" UNIQUE("order_id","id"),
	CONSTRAINT "order_lines_order_id_line_no_key" UNIQUE("order_id","line_no"),
	CONSTRAINT "order_lines_check" CHECK ("order_lines"."returned_qty" + "order_lines"."replacing_qty" <= "order_lines"."delivered_qty" AND "order_lines"."delivered_qty" <= "order_lines"."dispatched_qty" AND "order_lines"."dispatched_qty" <= "order_lines"."qty"),
	CONSTRAINT "order_lines_margin_paise_check" CHECK ("order_lines"."margin_paise" >= 0),
	CONSTRAINT "order_lines_paid_paise_check" CHECK ("order_lines"."paid_paise" >= 0),
	CONSTRAINT "order_lines_qty_check" CHECK ("order_lines"."qty" > 0),
	CONSTRAINT "order_lines_replacing_qty_check" CHECK ("order_lines"."replacing_qty" >= 0)
);
--> statement-breakpoint
CREATE TABLE "order_change_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"requested_by" uuid NOT NULL,
	"reason" varchar(500) NOT NULL,
	"status" varchar(30) DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_change_requests_reason_check" CHECK ("order_change_requests"."reason" ~ '\S'),
	CONSTRAINT "order_change_requests_status_check" CHECK ("order_change_requests"."status" IN ('open', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "dispatches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"transporter" varchar(100),
	"delivered_at" timestamp with time zone,
	"confirmed_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dispatches_order_id_id_key" UNIQUE("order_id","id"),
	CONSTRAINT "dispatches_transporter_trimmed" CHECK ("dispatches"."transporter" = btrim("dispatches"."transporter") AND "dispatches"."transporter" <> ''),
	CONSTRAINT "dispatches_check" CHECK ("dispatches"."delivered_at" IS NULL OR "dispatches"."confirmed_by" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "dispatch_lines" (
	"order_id" uuid NOT NULL,
	"dispatch_id" uuid NOT NULL,
	"order_line_id" bigint NOT NULL,
	"qty" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dispatch_lines_pkey" PRIMARY KEY("dispatch_id","order_line_id"),
	CONSTRAINT "dispatch_lines_qty_check" CHECK ("dispatch_lines"."qty" > 0)
);
--> statement-breakpoint
CREATE TABLE "order_returns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_line_id" bigint NOT NULL,
	"request_key" uuid NOT NULL,
	"qty" integer NOT NULL,
	"returned_by" uuid NOT NULL,
	"returned_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_returns_request_key_unique" UNIQUE("request_key"),
	CONSTRAINT "order_returns_qty_check" CHECK ("order_returns"."qty" > 0)
);
--> statement-breakpoint
CREATE TABLE "order_replacements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_line_id" bigint NOT NULL,
	"request_key" uuid NOT NULL,
	"qty" integer NOT NULL,
	"reason" varchar(500) NOT NULL,
	"status" varchar(30) DEFAULT 'open' NOT NULL,
	"made_by" uuid NOT NULL,
	"done_by" uuid,
	"done_at" timestamp with time zone,
	"cancel_reason" varchar(500),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_replacements_request_key_unique" UNIQUE("request_key"),
	CONSTRAINT "order_replacements_cancel_reason_check" CHECK ("order_replacements"."cancel_reason" ~ '\S'),
	CONSTRAINT "order_replacements_check" CHECK (("order_replacements"."status" = 'open') = ("order_replacements"."done_at" IS NULL)),
	CONSTRAINT "order_replacements_qty_check" CHECK ("order_replacements"."qty" > 0),
	CONSTRAINT "order_replacements_reason_check" CHECK ("order_replacements"."reason" ~ '\S'),
	CONSTRAINT "order_replacements_status_check" CHECK ("order_replacements"."status" IN ('open', 'delivered', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "number_formats" (
	"kind" varchar(30) PRIMARY KEY NOT NULL,
	"prefix" varchar(4) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "number_formats_kind_check" CHECK ("number_formats"."kind" IN ('invoice', 'credit_note')),
	CONSTRAINT "number_formats_prefix_check" CHECK ("number_formats"."prefix" ~ '^[A-Z]{1,4}$')
);
--> statement-breakpoint
CREATE TABLE "number_counters" (
	"prefix" varchar(4) NOT NULL,
	"financial_year" varchar(4) NOT NULL,
	"last_no" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "number_counters_pkey" PRIMARY KEY("prefix","financial_year"),
	CONSTRAINT "number_counters_prefix_check" CHECK ("number_counters"."prefix" ~ '^[A-Z]{1,4}$'),
	CONSTRAINT "number_counters_financial_year_check" CHECK ("number_counters"."financial_year" ~ '^[0-9]{4}$'),
	CONSTRAINT "number_counters_last_no_check" CHECK ("number_counters"."last_no" BETWEEN 1 AND 999999)
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" varchar(16) NOT NULL,
	"order_id" uuid NOT NULL,
	"payment_id" uuid NOT NULL,
	"customer_copy" jsonb NOT NULL,
	"seller_copy" jsonb NOT NULL,
	"seller_state_code" varchar(2) NOT NULL,
	"place_of_supply" varchar(2) NOT NULL,
	"issued_at" timestamp with time zone NOT NULL,
	"total_paise" bigint NOT NULL,
	"taxable_paise" bigint NOT NULL,
	"gst_paise" bigint NOT NULL,
	"cgst_paise" bigint NOT NULL,
	"sgst_paise" bigint NOT NULL,
	"igst_paise" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoices_number_unique" UNIQUE("number"),
	CONSTRAINT "invoices_order_id_unique" UNIQUE("order_id"),
	CONSTRAINT "invoices_payment_id_unique" UNIQUE("payment_id"),
	CONSTRAINT "invoices_id_order_id_key" UNIQUE("id","order_id"),
	CONSTRAINT "invoices_check" CHECK ("invoices"."taxable_paise" + "invoices"."gst_paise" = "invoices"."total_paise"),
	CONSTRAINT "invoices_gst_split_check" CHECK (CASE WHEN "invoices"."seller_state_code" = "invoices"."place_of_supply"
				THEN "invoices"."igst_paise" = 0 AND "invoices"."cgst_paise" + "invoices"."sgst_paise" = "invoices"."gst_paise"
				ELSE "invoices"."cgst_paise" = 0 AND "invoices"."sgst_paise" = 0 AND "invoices"."igst_paise" = "invoices"."gst_paise" END),
	CONSTRAINT "invoices_gst_parts_check" CHECK (LEAST("invoices"."cgst_paise", "invoices"."sgst_paise", "invoices"."igst_paise") >= 0),
	CONSTRAINT "invoices_number_check" CHECK ("invoices"."number" ~ '^[A-Z]{1,4}-[0-9]{4}-[0-9]{6}$'),
	CONSTRAINT "invoices_total_paise_check" CHECK ("invoices"."total_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "invoice_lines" (
	"invoice_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"line_no" integer NOT NULL,
	"order_line_id" bigint NOT NULL,
	"variant_copy" jsonb NOT NULL,
	"hsn" varchar(8) NOT NULL,
	"gst_bp" integer NOT NULL,
	"qty" integer NOT NULL,
	"mrp_paise" bigint NOT NULL,
	"price_paise" bigint NOT NULL,
	"amount_paise" bigint NOT NULL,
	"taxable_paise" bigint NOT NULL,
	"gst_paise" bigint NOT NULL,
	"cgst_paise" bigint NOT NULL,
	"sgst_paise" bigint NOT NULL,
	"igst_paise" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoice_lines_pkey" PRIMARY KEY("invoice_id","line_no"),
	CONSTRAINT "invoice_lines_order_line_id_unique" UNIQUE("order_line_id"),
	CONSTRAINT "invoice_lines_hsn_check" CHECK ("invoice_lines"."hsn" ~ '^[0-9]{4}([0-9]{2}){0,2}$'),
	CONSTRAINT "invoice_lines_check" CHECK ("invoice_lines"."amount_paise" = "invoice_lines"."qty" * "invoice_lines"."price_paise" AND "invoice_lines"."taxable_paise" + "invoice_lines"."gst_paise" = "invoice_lines"."amount_paise" AND "invoice_lines"."price_paise" <= "invoice_lines"."mrp_paise"),
	CONSTRAINT "invoice_lines_gst_bp_check" CHECK ("invoice_lines"."gst_bp" BETWEEN 0 AND 10000),
	CONSTRAINT "invoice_lines_gst_paise_check" CHECK ("invoice_lines"."gst_paise" >= 0),
	CONSTRAINT "invoice_lines_price_paise_check" CHECK ("invoice_lines"."price_paise" > 0),
	CONSTRAINT "invoice_lines_qty_check" CHECK ("invoice_lines"."qty" > 0),
	CONSTRAINT "invoice_lines_gst_split_check" CHECK ("invoice_lines"."cgst_paise" + "invoice_lines"."sgst_paise" + "invoice_lines"."igst_paise" = "invoice_lines"."gst_paise"
				AND ("invoice_lines"."igst_paise" = 0 OR ("invoice_lines"."cgst_paise" = 0 AND "invoice_lines"."sgst_paise" = 0))
				AND LEAST("invoice_lines"."cgst_paise", "invoice_lines"."sgst_paise", "invoice_lines"."igst_paise") >= 0)
);
--> statement-breakpoint
CREATE TABLE "refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"order_line_id" bigint,
	"amount_paise" bigint NOT NULL,
	"status" varchar(30) DEFAULT 'scheduled' NOT NULL,
	"transaction_id" varchar(50),
	"remark" varchar(500),
	"refunded_at" timestamp with time zone,
	"refunded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refunds_transaction_id_trimmed" CHECK ("refunds"."transaction_id" = btrim("refunds"."transaction_id") AND "refunds"."transaction_id" <> ''),
	CONSTRAINT "refunds_remark_check" CHECK ("refunds"."remark" ~ '\S'),
	CONSTRAINT "refunds_amount_paise_check" CHECK ("refunds"."amount_paise" > 0),
	CONSTRAINT "refunds_check" CHECK ("refunds"."status" <> 'refunded' OR ("refunds"."refunded_by" IS NOT NULL AND num_nonnulls("refunds"."transaction_id", "refunds"."remark") > 0)),
	CONSTRAINT "refunds_status_check" CHECK ("refunds"."status" IN ('scheduled', 'refunded'))
);
--> statement-breakpoint
CREATE TABLE "credit_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" varchar(16) NOT NULL,
	"refund_id" uuid NOT NULL,
	"invoice_id" uuid NOT NULL,
	"line_no" integer NOT NULL,
	"issued_at" timestamp with time zone NOT NULL,
	"gst_bp" integer NOT NULL,
	"place_of_supply" varchar(2) NOT NULL,
	"total_paise" bigint NOT NULL,
	"taxable_paise" bigint NOT NULL,
	"gst_paise" bigint NOT NULL,
	"cgst_paise" bigint NOT NULL,
	"sgst_paise" bigint NOT NULL,
	"igst_paise" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_notes_number_unique" UNIQUE("number"),
	CONSTRAINT "credit_notes_refund_id_unique" UNIQUE("refund_id"),
	CONSTRAINT "credit_notes_check" CHECK ("credit_notes"."taxable_paise" + "credit_notes"."gst_paise" = "credit_notes"."total_paise"),
	CONSTRAINT "credit_notes_gst_split_check" CHECK ("credit_notes"."cgst_paise" + "credit_notes"."sgst_paise" + "credit_notes"."igst_paise" = "credit_notes"."gst_paise"
				AND ("credit_notes"."igst_paise" = 0 OR ("credit_notes"."cgst_paise" = 0 AND "credit_notes"."sgst_paise" = 0))
				AND LEAST("credit_notes"."cgst_paise", "credit_notes"."sgst_paise", "credit_notes"."igst_paise") >= 0),
	CONSTRAINT "credit_notes_number_check" CHECK ("credit_notes"."number" ~ '^[A-Z]{1,4}-[0-9]{4}-[0-9]{6}$'),
	CONSTRAINT "credit_notes_total_paise_check" CHECK ("credit_notes"."total_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "distributor_remittances" (
	"order_id" uuid NOT NULL,
	"distributor_id" bigint NOT NULL,
	"expected_paise" bigint NOT NULL,
	"received_paise" bigint DEFAULT 0 NOT NULL,
	"status" varchar(30) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "distributor_remittances_pkey" PRIMARY KEY("order_id","distributor_id"),
	CONSTRAINT "distributor_remittances_check" CHECK ("distributor_remittances"."status" NOT IN ('received', 'reconciled') OR "distributor_remittances"."received_paise" >= "distributor_remittances"."expected_paise"),
	CONSTRAINT "distributor_remittances_expected_paise_check" CHECK ("distributor_remittances"."expected_paise" >= 0),
	CONSTRAINT "distributor_remittances_received_paise_check" CHECK ("distributor_remittances"."received_paise" >= 0),
	CONSTRAINT "distributor_remittances_status_check" CHECK ("distributor_remittances"."status" IN ('pending', 'part_received', 'received', 'reconciled', 'disputed'))
);
--> statement-breakpoint
CREATE TABLE "settlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"partner_id" uuid NOT NULL,
	"method" varchar(30) NOT NULL,
	"reference" varchar(50),
	"paid_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settlements_reference_trimmed" CHECK ("settlements"."reference" = btrim("settlements"."reference") AND "settlements"."reference" <> ''),
	CONSTRAINT "settlements_method_check" CHECK ("settlements"."method" IN ('neft', 'cash'))
);
--> statement-breakpoint
CREATE TABLE "settlement_orders" (
	"order_id" uuid PRIMARY KEY NOT NULL,
	"settlement_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "messages_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"unique_key" varchar(200) NOT NULL,
	"channel" varchar(30) NOT NULL,
	"template" varchar(50) NOT NULL,
	"payload" jsonb NOT NULL,
	"status" varchar(30) DEFAULT 'waiting' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "messages_unique_key_unique" UNIQUE("unique_key"),
	CONSTRAINT "messages_unique_key_trimmed" CHECK ("messages"."unique_key" = btrim("messages"."unique_key") AND "messages"."unique_key" <> ''),
	CONSTRAINT "messages_channel_check" CHECK ("messages"."channel" IN ('email', 'whatsapp')),
	CONSTRAINT "messages_payload_check" CHECK ("messages"."payload"::text !~* '"(link|url|token|otp|pin|password|login_code|secret)":'),
	CONSTRAINT "messages_status_check" CHECK ("messages"."status" IN ('waiting', 'sent', 'delivered', 'failed', 'unknown')),
	CONSTRAINT "messages_template_check" CHECK ("messages"."template" NOT IN ('login_code', 'mobile_code', 'invite', 'password_reset', 'pin_reset'))
);
--> statement-breakpoint
CREATE TABLE "history" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "history_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"at" timestamp with time zone NOT NULL,
	"actor_id" uuid,
	"acting_for" uuid,
	"reason" varchar(500),
	"db_user" varchar(63) NOT NULL,
	"table_name" varchar(63) NOT NULL,
	"action" varchar(30) NOT NULL,
	"before" jsonb,
	"after" jsonb
);
--> statement-breakpoint
ALTER TABLE "states" DROP CONSTRAINT "states_name_key";--> statement-breakpoint
ALTER TABLE "finish_options" DROP CONSTRAINT "finish_options_name_unique";--> statement-breakpoint
ALTER TABLE "finish_options" DROP CONSTRAINT "finish_options_code_check";--> statement-breakpoint
ALTER TABLE "dimensions_options" DROP CONSTRAINT "dimensions_options_code_check";--> statement-breakpoint
ALTER TABLE "company_profile" DROP CONSTRAINT "company_profile_state_code_fkey";
--> statement-breakpoint
ALTER TABLE "company_profile" ALTER COLUMN "state_code" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "company_profile" ALTER COLUMN "postal_code" SET DATA TYPE varchar(10);--> statement-breakpoint
ALTER TABLE "company_profile" ADD COLUMN "country" varchar(60) DEFAULT 'India' NOT NULL;--> statement-breakpoint
ALTER TABLE "admins" ADD CONSTRAINT "admins_id_role_fkey" FOREIGN KEY ("id","role") REFERENCES "public"."accounts"("id","role") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "partners" ADD CONSTRAINT "partners_id_role_fkey" FOREIGN KEY ("id","role") REFERENCES "public"."accounts"("id","role") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "partners" ADD CONSTRAINT "partners_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "public"."states"("code") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "partner_bank_accounts" ADD CONSTRAINT "partner_bank_accounts_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "partner_bank_accounts" ADD CONSTRAINT "partner_bank_accounts_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "product_kinds" ADD CONSTRAINT "product_kinds_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "brands" ADD CONSTRAINT "brands_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "public"."states"("code") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brand_name_fkey" FOREIGN KEY ("brand_id","brand_name") REFERENCES "public"."brands"("id","name") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_collection_id_brand_id_fkey" FOREIGN KEY ("collection_id","brand_id") REFERENCES "public"."collections"("id","brand_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_kind_id_fkey" FOREIGN KEY ("kind_id") REFERENCES "public"."product_kinds"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "laminate_attributes" ADD CONSTRAINT "laminate_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "laminate_attributes" ADD CONSTRAINT "laminate_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "laminate_attributes" ADD CONSTRAINT "laminate_attributes_dimensions_fkey" FOREIGN KEY ("dimensions") REFERENCES "public"."dimensions_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "laminate_attributes" ADD CONSTRAINT "laminate_attributes_finish_fkey" FOREIGN KEY ("finish") REFERENCES "public"."finish_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "edge_band_attributes" ADD CONSTRAINT "edge_band_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "edge_band_attributes" ADD CONSTRAINT "edge_band_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "edge_band_attributes" ADD CONSTRAINT "edge_band_attributes_finish_fkey" FOREIGN KEY ("finish") REFERENCES "public"."finish_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "louver_attributes" ADD CONSTRAINT "louver_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "louver_attributes" ADD CONSTRAINT "louver_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "louver_attributes" ADD CONSTRAINT "louver_attributes_dimensions_fkey" FOREIGN KEY ("dimensions") REFERENCES "public"."dimensions_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "louver_attributes" ADD CONSTRAINT "louver_attributes_finish_fkey" FOREIGN KEY ("finish") REFERENCES "public"."finish_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "panel_attributes" ADD CONSTRAINT "panel_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "panel_attributes" ADD CONSTRAINT "panel_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "panel_attributes" ADD CONSTRAINT "panel_attributes_dimensions_fkey" FOREIGN KEY ("dimensions") REFERENCES "public"."dimensions_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "panel_attributes" ADD CONSTRAINT "panel_attributes_finish_fkey" FOREIGN KEY ("finish") REFERENCES "public"."finish_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "ply_attributes" ADD CONSTRAINT "ply_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "ply_attributes" ADD CONSTRAINT "ply_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "ply_attributes" ADD CONSTRAINT "ply_attributes_dimensions_fkey" FOREIGN KEY ("dimensions") REFERENCES "public"."dimensions_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "hardware_attributes" ADD CONSTRAINT "hardware_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "hardware_attributes" ADD CONSTRAINT "hardware_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "hardware_attributes" ADD CONSTRAINT "hardware_attributes_finish_fkey" FOREIGN KEY ("finish") REFERENCES "public"."finish_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "moulding_attributes" ADD CONSTRAINT "moulding_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "moulding_attributes" ADD CONSTRAINT "moulding_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "moulding_attributes" ADD CONSTRAINT "moulding_attributes_dimensions_fkey" FOREIGN KEY ("dimensions") REFERENCES "public"."dimensions_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "moulding_attributes" ADD CONSTRAINT "moulding_attributes_finish_fkey" FOREIGN KEY ("finish") REFERENCES "public"."finish_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "adhesive_attributes" ADD CONSTRAINT "adhesive_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "adhesive_attributes" ADD CONSTRAINT "adhesive_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "flooring_attributes" ADD CONSTRAINT "flooring_attributes_product_id_kind_id_fkey" FOREIGN KEY ("product_id","kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "flooring_attributes" ADD CONSTRAINT "flooring_attributes_variant_id_product_id_fkey" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "flooring_attributes" ADD CONSTRAINT "flooring_attributes_dimensions_fkey" FOREIGN KEY ("dimensions") REFERENCES "public"."dimensions_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "flooring_attributes" ADD CONSTRAINT "flooring_attributes_finish_fkey" FOREIGN KEY ("finish") REFERENCES "public"."finish_options"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "product_recommendations" ADD CONSTRAINT "product_recommendations_product_id_product_kind_id_fkey" FOREIGN KEY ("product_id","product_kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "product_recommendations" ADD CONSTRAINT "product_recommendations_recommended_id_recommended_kind_id_fkey" FOREIGN KEY ("recommended_id","recommended_kind_id") REFERENCES "public"."products"("id","kind_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "variant_media" ADD CONSTRAINT "variant_media_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "variant_media" ADD CONSTRAINT "variant_media_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "public"."states"("code") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "distributor_brands" ADD CONSTRAINT "distributor_brands" FOREIGN KEY ("distributor_id") REFERENCES "public"."distributors"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "distributor_rates_dlp" ADD CONSTRAINT "distributor_rates_dlp" FOREIGN KEY ("variant_id","product_id") REFERENCES "public"."product_variants"("id","product_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_versions" ADD CONSTRAINT "price_sheet_versions_published_by_fkey" FOREIGN KEY ("published_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_versions" ADD CONSTRAINT "price_sheet_versions_sheet_id_fkey" FOREIGN KEY ("sheet_id") REFERENCES "public"."price_sheets"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_brand_distributors" ADD CONSTRAINT "price_sheet_brand_distributors_brand_id_distributor_id_fkey" FOREIGN KEY ("brand_id","distributor_id") REFERENCES "public"."distributor_brands"("brand_id","distributor_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_brand_distributors" ADD CONSTRAINT "price_sheet_brand_distributors_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_brand_distributors" ADD CONSTRAINT "price_sheet_brand_distributors_version_id_sheet_id_fkey" FOREIGN KEY ("version_id","sheet_id") REFERENCES "public"."price_sheet_versions"("id","sheet_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_rules" ADD CONSTRAINT "price_rules_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "public"."price_sheet_versions"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_items" ADD CONSTRAINT "price_sheet_items_variant_id_distributor_id_fkey" FOREIGN KEY ("variant_id","distributor_id") REFERENCES "public"."distributor_rates_dlp"("variant_id","distributor_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_items" ADD CONSTRAINT "price_sheet_items_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "public"."price_rules"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_items" ADD CONSTRAINT "price_sheet_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_items" ADD CONSTRAINT "price_sheet_items_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "public"."price_sheet_versions"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_assignments" ADD CONSTRAINT "price_sheet_assignments_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "price_sheet_assignments" ADD CONSTRAINT "price_sheet_assignments_sheet_id_fkey" FOREIGN KEY ("sheet_id") REFERENCES "public"."price_sheets"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "public"."states"("code") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "requirement_items" ADD CONSTRAINT "requirement_items_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "public"."requirements"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "requirement_items" ADD CONSTRAINT "requirement_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "requirement_line_overrides" ADD CONSTRAINT "requirement_line_overrides_variant_id_distributor_id_fkey" FOREIGN KEY ("variant_id","distributor_id") REFERENCES "public"."distributor_rates_dlp"("variant_id","distributor_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "requirement_line_overrides" ADD CONSTRAINT "requirement_line_overrides_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "public"."requirements"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "requirement_line_overrides" ADD CONSTRAINT "requirement_line_overrides_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "stock_checks" ADD CONSTRAINT "stock_checks_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "public"."requirements"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "stock_check_lines" ADD CONSTRAINT "stock_check_lines_answered_by_fkey" FOREIGN KEY ("answered_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "stock_check_lines" ADD CONSTRAINT "stock_check_lines_check_id_fkey" FOREIGN KEY ("check_id") REFERENCES "public"."stock_checks"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "stock_check_lines" ADD CONSTRAINT "stock_check_lines_variant_id_distributor_id_fkey" FOREIGN KEY ("variant_id","distributor_id") REFERENCES "public"."distributor_rates_dlp"("variant_id","distributor_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "stock_check_lines" ADD CONSTRAINT "stock_check_lines_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "proformas" ADD CONSTRAINT "proformas_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "proformas" ADD CONSTRAINT "proformas_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "proformas" ADD CONSTRAINT "proformas_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "public"."requirements"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "proformas" ADD CONSTRAINT "proformas_stock_check_id_fkey" FOREIGN KEY ("stock_check_id") REFERENCES "public"."stock_checks"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "proformas" ADD CONSTRAINT "proformas_stock_override_by_fkey" FOREIGN KEY ("stock_override_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "proforma_lines" ADD CONSTRAINT "proforma_lines_distributor_id_fkey" FOREIGN KEY ("distributor_id") REFERENCES "public"."distributors"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "proforma_lines" ADD CONSTRAINT "proforma_lines_proforma_id_fkey" FOREIGN KEY ("proforma_id") REFERENCES "public"."proformas"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "proforma_lines" ADD CONSTRAINT "proforma_lines_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "direct_docs" ADD CONSTRAINT "direct_docs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "direct_docs" ADD CONSTRAINT "direct_docs_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "direct_docs" ADD CONSTRAINT "direct_docs_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "public"."direct_docs"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "direct_docs" ADD CONSTRAINT "direct_docs_revises_fkey" FOREIGN KEY ("revises") REFERENCES "public"."direct_docs"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "direct_lines" ADD CONSTRAINT "direct_lines_variant_id_distributor_id_fkey" FOREIGN KEY ("variant_id","distributor_id") REFERENCES "public"."distributor_rates_dlp"("variant_id","distributor_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "direct_lines" ADD CONSTRAINT "direct_lines_doc_id_fkey" FOREIGN KEY ("doc_id") REFERENCES "public"."direct_docs"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "direct_lines" ADD CONSTRAINT "direct_lines_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_direct_id_fkey" FOREIGN KEY ("direct_id") REFERENCES "public"."direct_docs"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_marked_by_fkey" FOREIGN KEY ("marked_by") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_proforma_id_fkey" FOREIGN KEY ("proforma_id") REFERENCES "public"."proformas"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_receipt_file_id_fkey" FOREIGN KEY ("receipt_file_id") REFERENCES "public"."files"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_direct_id_fkey" FOREIGN KEY ("direct_id") REFERENCES "public"."direct_docs"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_proforma_id_fkey" FOREIGN KEY ("proforma_id") REFERENCES "public"."proformas"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "public"."requirements"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "order_lines_distributor_id_fkey" FOREIGN KEY ("distributor_id") REFERENCES "public"."distributors"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "order_lines_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "order_lines_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_change_requests" ADD CONSTRAINT "order_change_requests_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_change_requests" ADD CONSTRAINT "order_change_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "dispatches" ADD CONSTRAINT "dispatches_confirmed_by_fkey" FOREIGN KEY ("confirmed_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "dispatches" ADD CONSTRAINT "dispatches_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "dispatch_lines" ADD CONSTRAINT "dispatch_lines_order_id_dispatch_id_fkey" FOREIGN KEY ("order_id","dispatch_id") REFERENCES "public"."dispatches"("order_id","id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "dispatch_lines" ADD CONSTRAINT "dispatch_lines_order_id_order_line_id_fkey" FOREIGN KEY ("order_id","order_line_id") REFERENCES "public"."order_lines"("order_id","id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_returns" ADD CONSTRAINT "order_returns_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "public"."order_lines"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_returns" ADD CONSTRAINT "order_returns_returned_by_fkey" FOREIGN KEY ("returned_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_replacements" ADD CONSTRAINT "order_replacements_done_by_fkey" FOREIGN KEY ("done_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_replacements" ADD CONSTRAINT "order_replacements_made_by_fkey" FOREIGN KEY ("made_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "order_replacements" ADD CONSTRAINT "order_replacements_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "public"."order_lines"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_place_of_supply_fkey" FOREIGN KEY ("place_of_supply") REFERENCES "public"."states"("code") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_seller_state_code_fkey" FOREIGN KEY ("seller_state_code") REFERENCES "public"."states"("code") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_invoice_id_order_id_fkey" FOREIGN KEY ("invoice_id","order_id") REFERENCES "public"."invoices"("id","order_id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_order_id_order_line_id_fkey" FOREIGN KEY ("order_id","order_line_id") REFERENCES "public"."order_lines"("order_id","id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "public"."order_lines"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_refunded_by_fkey" FOREIGN KEY ("refunded_by") REFERENCES "public"."admins"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_invoice_id_line_no_fkey" FOREIGN KEY ("invoice_id","line_no") REFERENCES "public"."invoice_lines"("invoice_id","line_no") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_place_of_supply_fkey" FOREIGN KEY ("place_of_supply") REFERENCES "public"."states"("code") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_refund_id_fkey" FOREIGN KEY ("refund_id") REFERENCES "public"."refunds"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "distributor_remittances" ADD CONSTRAINT "distributor_remittances_distributor_id_fkey" FOREIGN KEY ("distributor_id") REFERENCES "public"."distributors"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "distributor_remittances" ADD CONSTRAINT "distributor_remittances_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "settlement_orders" ADD CONSTRAINT "settlement_orders_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "settlement_orders" ADD CONSTRAINT "settlement_orders_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "public"."settlements"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "history" ADD CONSTRAINT "history_acting_for_fkey" FOREIGN KEY ("acting_for") REFERENCES "public"."partners"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "history" ADD CONSTRAINT "history_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_email_once" ON "accounts" USING btree (lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_mobile_once" ON "accounts" USING btree ("mobile");--> statement-breakpoint
CREATE UNIQUE INDEX "one_approved_bank" ON "partner_bank_accounts" USING btree ("partner_id") WHERE "partner_bank_accounts"."status" = 'approved';--> statement-breakpoint
CREATE UNIQUE INDEX "categories_name_once" ON "categories" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "product_kinds_kind_once" ON "product_kinds" USING btree (lower("kind"));--> statement-breakpoint
CREATE UNIQUE INDEX "brands_name_once" ON "brands" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "one_collection_name" ON "collections" USING btree ("brand_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "one_name" ON "products" USING btree ("brand_id",lower("name")) WHERE "products"."code" IS NULL;--> statement-breakpoint
CREATE INDEX "products_brand_kind" ON "products" USING btree ("brand_id","kind_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_variants_external_sku_key" ON "product_variants" USING btree (lower("external_sku"));--> statement-breakpoint
CREATE UNIQUE INDEX "product_variants_internal_sku_key" ON "product_variants" USING btree (lower("internal_sku"));--> statement-breakpoint
CREATE UNIQUE INDEX "one_main" ON "product_variants" USING btree ("product_id") WHERE "product_variants"."is_main" = true;--> statement-breakpoint
CREATE INDEX "variants_by_product" ON "product_variants" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "laminate_by_product" ON "laminate_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "edge_band_by_product" ON "edge_band_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "louver_by_product" ON "louver_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "panel_by_product" ON "panel_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "ply_by_product" ON "ply_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "hardware_by_product" ON "hardware_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "moulding_by_product" ON "moulding_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "adhesive_by_product" ON "adhesive_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "flooring_by_product" ON "flooring_attributes" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "files_relative_path_once" ON "files" USING btree (lower("relative_path"));--> statement-breakpoint
CREATE UNIQUE INDEX "one_picture_each" ON "variant_media" USING btree ("variant_id","purpose") WHERE "variant_media"."purpose" IN ('thumbnail', 'main', 'swatch');--> statement-breakpoint
CREATE UNIQUE INDEX "price_sheets_name_once" ON "price_sheets" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "one_draft" ON "price_sheet_versions" USING btree ("sheet_id") WHERE "price_sheet_versions"."status" = 'draft';--> statement-breakpoint
CREATE UNIQUE INDEX "one_published" ON "price_sheet_versions" USING btree ("sheet_id") WHERE "price_sheet_versions"."status" = 'published';--> statement-breakpoint
CREATE INDEX "rules_by_version" ON "price_rules" USING btree ("version_id");--> statement-breakpoint
CREATE INDEX "price_sheet_items_variant_id_idx" ON "price_sheet_items" USING btree ("variant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_sheet_per_partner" ON "price_sheet_assignments" USING btree ("partner_id") WHERE "price_sheet_assignments"."ended_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "five_requirements" ON "requirements" USING btree ("partner_id","slot") WHERE "requirements"."status" NOT IN ('ordered', 'closed');--> statement-breakpoint
CREATE INDEX "requirements_by_partner" ON "requirements" USING btree ("partner_id");--> statement-breakpoint
CREATE INDEX "checks_by_requirement" ON "stock_checks" USING btree ("requirement_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_live_check" ON "stock_checks" USING btree ("requirement_id") WHERE "stock_checks"."status" <> 'void';--> statement-breakpoint
CREATE UNIQUE INDEX "one_live_proforma" ON "proformas" USING btree ("requirement_id") WHERE "proformas"."status" IN ('open', 'payment_marked');--> statement-breakpoint
CREATE INDEX "proformas_by_requirement" ON "proformas" USING btree ("requirement_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_new_version" ON "direct_docs" USING btree ("revises") WHERE "direct_docs"."status" <> 'cancelled';--> statement-breakpoint
CREATE UNIQUE INDEX "one_sale_per_quotation" ON "direct_docs" USING btree ("quotation_id") WHERE "direct_docs"."status" <> 'cancelled';--> statement-breakpoint
CREATE UNIQUE INDEX "one_live_direct_payment" ON "payments" USING btree ("direct_id") WHERE "payments"."status" <> 'closed';--> statement-breakpoint
CREATE UNIQUE INDEX "one_live_payment" ON "payments" USING btree ("proforma_id") WHERE "payments"."status" <> 'closed';--> statement-breakpoint
CREATE INDEX "payments_by_proforma" ON "payments" USING btree ("proforma_id");--> statement-breakpoint
CREATE INDEX "orders_by_partner" ON "orders" USING btree ("partner_id","created_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "returns_by_line" ON "order_returns" USING btree ("order_line_id");--> statement-breakpoint
CREATE INDEX "replacements_by_line" ON "order_replacements" USING btree ("order_line_id");--> statement-breakpoint
CREATE INDEX "invoice_lines_by_order" ON "invoice_lines" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "refunds_by_line" ON "refunds" USING btree ("order_line_id");--> statement-breakpoint
CREATE INDEX "refunds_by_payment" ON "refunds" USING btree ("payment_id");--> statement-breakpoint
CREATE INDEX "history_by_table" ON "history" USING btree ("table_name","at");--> statement-breakpoint
CREATE INDEX "history_by_time" ON "history" USING btree ("at");--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "public"."states"("code") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
CREATE UNIQUE INDEX "states_name_once" ON "states" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "finish_options_name_once" ON "finish_options" USING btree (lower("name"));--> statement-breakpoint
ALTER TABLE "states" ADD CONSTRAINT "states_name_trimmed" CHECK ("states"."name" = btrim("states"."name") AND "states"."name" <> '');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_address_check" CHECK (num_nonnulls("company_profile"."address_line_1", "company_profile"."address_line_2", "company_profile"."city", "company_profile"."state_code", "company_profile"."country", "company_profile"."postal_code") = 0
		OR (num_nulls("company_profile"."address_line_1", "company_profile"."city", "company_profile"."country", "company_profile"."postal_code") = 0
			AND CASE WHEN "company_profile"."country" = 'India'
				THEN "company_profile"."state_code" IS NOT NULL AND "company_profile"."postal_code" ~ '^[1-9][0-9]{5}$'
				ELSE "company_profile"."state_code" IS NULL END));--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_address_line_1_check" CHECK ("company_profile"."address_line_1" ~ '\S');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_address_line_2_check" CHECK ("company_profile"."address_line_2" ~ '\S');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_city_trimmed" CHECK ("company_profile"."city" = btrim("company_profile"."city") AND "company_profile"."city" <> '');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_country_trimmed" CHECK ("company_profile"."country" = btrim("company_profile"."country") AND "company_profile"."country" <> '');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_postal_code_trimmed" CHECK ("company_profile"."postal_code" = btrim("company_profile"."postal_code") AND "company_profile"."postal_code" <> '');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_country_check" CHECK ("company_profile"."country" = 'India');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_legal_name_trimmed" CHECK ("company_profile"."legal_name" = btrim("company_profile"."legal_name") AND "company_profile"."legal_name" <> '');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_trade_name_trimmed" CHECK ("company_profile"."trade_name" = btrim("company_profile"."trade_name") AND "company_profile"."trade_name" <> '');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_phone_check" CHECK ("company_profile"."phone" ~ '^[+][1-9][0-9]{6,14}$');--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_email_check" CHECK ("company_profile"."email" ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');--> statement-breakpoint
ALTER TABLE "finish_options" ADD CONSTRAINT "finish_options_name_trimmed" CHECK ("finish_options"."name" = btrim("finish_options"."name") AND "finish_options"."name" <> '');--> statement-breakpoint
ALTER TABLE "finish_options" ADD CONSTRAINT "finish_options_code_check" CHECK ("finish_options"."code" = btrim("finish_options"."code") AND "finish_options"."code" <> '');--> statement-breakpoint
ALTER TABLE "dimensions_options" ADD CONSTRAINT "dimensions_options_code_check" CHECK ("dimensions_options"."code" = btrim("dimensions_options"."code") AND "dimensions_options"."code" <> '');--> statement-breakpoint
CREATE VIEW "public"."brand_kind" AS (SELECT DISTINCT brand_id, kind_id FROM products);--> statement-breakpoint
CREATE VIEW "public"."variant_complete" AS (SELECT variant_id, complete FROM laminate_attributes
UNION ALL
SELECT variant_id, complete FROM edge_band_attributes
UNION ALL
SELECT variant_id, complete FROM louver_attributes
UNION ALL
SELECT variant_id, complete FROM panel_attributes
UNION ALL
SELECT variant_id, complete FROM ply_attributes
UNION ALL
SELECT variant_id, complete FROM hardware_attributes
UNION ALL
SELECT variant_id, complete FROM moulding_attributes
UNION ALL
SELECT variant_id, complete FROM adhesive_attributes
UNION ALL
SELECT variant_id, complete FROM flooring_attributes);