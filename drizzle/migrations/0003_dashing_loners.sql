CREATE TYPE "public"."adhesive_type_options" AS ENUM('PVA', 'Contact', 'Hot Melt', 'PU', 'Epoxy');--> statement-breakpoint
CREATE TYPE "public"."appearance_grade_options" AS ENUM('AA', 'AB', 'BB');--> statement-breakpoint
CREATE TYPE "public"."backing_options" AS ENUM('None', 'Paper', 'Fleece', 'Fabric', 'Fibre', 'Translucent', 'Self-Adhesive');--> statement-breakpoint
CREATE TYPE "public"."bending_class_options" AS ENUM('F10', 'F20', 'F30', 'F40', 'F50');--> statement-breakpoint
CREATE TYPE "public"."chip_size_options" AS ENUM('15 x 15 mm', '25 x 25 mm');--> statement-breakpoint
CREATE TYPE "public"."colour_family_options" AS ENUM('White', 'Off-White', 'Beige', 'Brown', 'Wood (light)', 'Wood (dark)', 'Grey', 'Black', 'Blue', 'Green', 'Red', 'Yellow', 'Pink', 'Multi-colour', 'Metallic');--> statement-breakpoint
CREATE TYPE "public"."core_options" AS ENUM('Hardwood', 'Poplar', 'Gurjan', 'Alternate (Hardwood + Poplar)');--> statement-breakpoint
CREATE TYPE "public"."decorated_sides_options" AS ENUM('None', 'One', 'Both');--> statement-breakpoint
CREATE TYPE "public"."emission_class_options" AS ENUM('E1', 'E2');--> statement-breakpoint
CREATE TYPE "public"."face_veneer_options" AS ENUM('Gurjan', 'Beech', 'Okoume');--> statement-breakpoint
CREATE TYPE "public"."fire_ratings_options" AS ENUM('BS 476-7 Class 1', 'BS 476-7 Class 2', 'BS 476 Class 0', 'EN 13501-1 B-s1,d0', 'EN 13501-1 C-s2,d0');--> statement-breakpoint
CREATE TYPE "public"."grade_options" AS ENUM('MR', 'BWR', 'BWP', 'HMR');--> statement-breakpoint
CREATE TYPE "public"."hardware_type_optoins" AS ENUM('Hinge', 'Channel', 'Handle', 'Screw');--> statement-breakpoint
CREATE TYPE "public"."is_standard_options" AS ENUM('IS 2046', 'IS 303', 'IS 710', 'IS 5509', 'IS 12406', 'IS 14587', 'IS 848', 'IS 1328');--> statement-breakpoint
CREATE TYPE "public"."laminate_types" AS ENUM('Veneer', 'Laminates (HPL)', 'PVC Laminates', 'Acrylic Laminates', 'Inner Laminates', 'Printed Laminates');--> statement-breakpoint
CREATE TYPE "public"."lock_type_options" AS ENUM('Click', 'Glue down');--> statement-breakpoint
CREATE TYPE "public"."louver_types" AS ENUM('Charcoal Louvers', 'Fluted Laminates', 'Fluted Acrylic', 'Fluted PVC', 'WPC Louvers', 'MDF', '3D HDHMR Louvers', 'Flexi Louvers');--> statement-breakpoint
CREATE TYPE "public"."materail_options" AS ENUM('HPL', 'PVC', 'Acrylic', 'MDF', 'WPC', 'PU', 'Charcoal', 'Ceramic', 'Stone', 'Metal', 'Wood');--> statement-breakpoint
CREATE TYPE "public"."natural_or_recon_options" AS ENUM('Natural', 'Recon');--> statement-breakpoint
CREATE TYPE "public"."overlay_options" AS ENUM('Full', 'Half', 'Inset');--> statement-breakpoint
CREATE TYPE "public"."pack_size_options" AS ENUM('500 g', '1 kg', '5 kg', '20 kg', '50 kg');--> statement-breakpoint
CREATE TYPE "public"."panel_types" AS ENUM('Charcoal Paneling', 'Textured PVC', 'Stone Veneers', 'PU Stone', 'Clay Sheet', '3D MDF', 'Mosaics', 'Clads');--> statement-breakpoint
CREATE TYPE "public"."ply_types" AS ENUM('Plywood', 'MDF Board', 'HDHMR', 'BWP Ply', 'Marine Board', 'Marine Ply');--> statement-breakpoint
CREATE TYPE "public"."profile_options" AS ENUM('Square', 'V-groove', 'U-groove', 'Half-Round (Pencil)');--> statement-breakpoint
CREATE TYPE "public"."profile_shape_options" AS ENUM('Flat', 'Bead', 'Cove', 'Ogee', 'Ovolo (Quarter Round)', 'Step');--> statement-breakpoint
CREATE TYPE "public"."profile_use_options" AS ENUM('Cornice', 'Skirting', 'Panel Moulding', 'Beading', 'Architrave', 'Chair Rail');--> statement-breakpoint
CREATE TYPE "public"."size_options" AS ENUM('Standard');--> statement-breakpoint
CREATE TYPE "public"."special_feature_options" AS ENUM('Anti-Scratch', 'Anti-Fingerprint', 'Antibacterial', 'UV Resistant');--> statement-breakpoint
CREATE TYPE "public"."texture_options" AS ENUM('None', 'Plain', 'Wood Grain', 'Stone', 'Fabric');--> statement-breakpoint
CREATE TYPE "public"."underlay_options" AS ENUM('None', 'IXPE');--> statement-breakpoint
CREATE TYPE "public"."use_area_options" AS ENUM('Indoor', 'Outdoor', 'Both');--> statement-breakpoint
CREATE TYPE "public"."veneer_cut_options" AS ENUM('Crown (Flat)', 'Quarter', 'Rotary', 'Rift', 'Half-Round');--> statement-breakpoint
CREATE TYPE "public"."water_resistance_options" AS ENUM('None', 'Water Resistant', 'Waterproof');--> statement-breakpoint
CREATE TYPE "public"."wood_type_options" AS ENUM('Teak', 'Burma Teak', 'Oak', 'Walnut', 'Ash', 'Wenge', 'Sycamore', 'Santos', 'Louro Preto', 'Sapeli', 'Anigre', 'Chestnut', 'Cherry');--> statement-breakpoint
CREATE TABLE "states" (
	"code" varchar(2) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "states_name_key" UNIQUE("name"),
	CONSTRAINT "states_code_check" CHECK ("states"."code" ~ '^[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "company_profile" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"legal_name" varchar(200) NOT NULL,
	"trade_name" varchar(200),
	"gstin" varchar(15) NOT NULL,
	"address_line_1" varchar(200) NOT NULL,
	"address_line_2" varchar(200),
	"city" varchar(100) NOT NULL,
	"state_code" varchar(2) NOT NULL,
	"postal_code" varchar(6) NOT NULL,
	"email" varchar(254),
	"phone" varchar(20),
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "company_profile_id_check" CHECK ("company_profile"."id" = 1),
	CONSTRAINT "company_profile_gstin_check" CHECK ("company_profile"."gstin" ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
	CONSTRAINT "company_profile_gstin_state_check" CHECK (left("company_profile"."gstin", 2) = "company_profile"."state_code")
);
--> statement-breakpoint
CREATE TABLE "finish_options" (
	"code" varchar(15) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "finish_options_name_unique" UNIQUE("name"),
	CONSTRAINT "finish_options_code_check" CHECK (btrim("finish_options"."code") <> '')
);
--> statement-breakpoint
CREATE TABLE "dimensions_options" (
	"code" varchar(30) PRIMARY KEY NOT NULL,
	"length_ft" numeric(6, 2) NOT NULL,
	"width_ft" numeric(6, 2) NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "dimensions_options_size_key" UNIQUE("length_ft","width_ft"),
	CONSTRAINT "dimensions_options_code_check" CHECK (btrim("dimensions_options"."code") <> ''),
	CONSTRAINT "dimensions_options_size_check" CHECK ("dimensions_options"."length_ft" > 0 AND "dimensions_options"."width_ft" > 0)
);
--> statement-breakpoint
DROP VIEW "public"."user_emails";--> statement-breakpoint
DROP TABLE "users" CASCADE;--> statement-breakpoint
ALTER TABLE "company_profile" ADD CONSTRAINT "company_profile_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "public"."states"("code") ON DELETE no action ON UPDATE no action;