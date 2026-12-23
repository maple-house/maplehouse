import { pgEnum } from "drizzle-orm/pg-core";

// Colour Family Options
export const colourFamilyOptions = pgEnum("colour_family_options", [
	"White",
	"Off-White",
	"Beige",
	"Brown",
	"Wood (light)",
	"Wood (dark)",
	"Grey",
	"Black",
	"Blue",
	"Green",
	"Red",
	"Yellow",
	"Pink",
	"Multi-colour",
	"Metallic",
]);
export type ColourFamilies = (typeof colourFamilyOptions.enumValues)[number];

// Texture Options
export const textureOptions = pgEnum("texture_options", [
	"None",
	"Plain",
	"Wood Grain",
	"Stone",
	"Fabric",
]);
export type Textures = (typeof textureOptions.enumValues)[number];

// Material Options
export const materialOptions = pgEnum("materail_options", [
	"HPL",
	"PVC",
	"Acrylic",
	"MDF",
	"WPC",
	"PU",
	"Charcoal",
	"Ceramic",
	"Stone",
	"Metal",
	"Wood",
]);
export type Materials = (typeof materialOptions.enumValues)[number];

// Grade Options
export const gradeOptions = pgEnum("grade_options", ["MR", "BWR", "BWP", "HMR"]);
export type Grades = (typeof gradeOptions.enumValues)[number];

// Core Options
export const coreOptions = pgEnum("core_options", [
	"Hardwood",
	"Poplar",
	"Gurjan",
	"Alternate (Hardwood + Poplar)",
]);
export type Cores = (typeof coreOptions.enumValues)[number];

// Wood Type Options
export const woodTypeOptions = pgEnum("wood_type_options", [
	"Teak",
	"Burma Teak",
	"Oak",
	"Walnut",
	"Ash",
	"Wenge",
	"Sycamore",
	"Santos",
	"Louro Preto",
	"Sapeli",
	"Anigre",
	"Chestnut",
	"Cherry",
]);
export type WoodTypes = (typeof woodTypeOptions.enumValues)[number];

// Profile Options
export const profileOptions = pgEnum("profile_options", [
	"Square",
	"V-groove",
	"U-groove",
	"Half-Round (Pencil)",
]);
export type Profiles = (typeof profileOptions.enumValues)[number];

// Profile Shape Options
export const profileShapeOptions = pgEnum("profile_shape_options", [
	"Flat",
	"Bead",
	"Cove",
	"Ogee",
	"Ovolo (Quarter Round)",
	"Step",
]);
export type ProfileShapes = (typeof profileShapeOptions.enumValues)[number];

// Profile Use Options
export const profileUseOptions = pgEnum("profile_use_options", [
	"Cornice",
	"Skirting",
	"Panel Moulding",
	"Beading",
	"Architrave",
	"Chair Rail",
]);
export type ProfileUses = (typeof profileUseOptions.enumValues)[number];

// Adhesive Type Options
export const adhesiveTypeOptions = pgEnum("adhesive_type_options", [
	"PVA",
	"Contact",
	"Hot Melt",
	"PU",
	"Epoxy",
]);
export type AdhesiveTypes = (typeof adhesiveTypeOptions.enumValues)[number];

// Pack Size Options
export const packSizeOptions = pgEnum("pack_size_options", [
	"500 g",
	"1 kg",
	"5 kg",
	"20 kg",
	"50 kg",
]);
export type PackSizes = (typeof packSizeOptions.enumValues)[number];

// Hardware Type Options
export const hardwareTypeOptions = pgEnum("hardware_type_optoins", [
	"Hinge",
	"Channel",
	"Handle",
	"Screw",
]);
export type HardwareTypes = (typeof hardwareTypeOptions.enumValues)[number];

// Use Area Options
export const areaOptions = pgEnum("use_area_options", ["Indoor", "Outdoor", "Both"]);
export type UseAreas = (typeof areaOptions.enumValues)[number];

// Water Resistance Options
export const waterResistanceOptions = pgEnum("water_resistance_options", [
	"None",
	"Water Resistant",
	"Waterproof",
]);
export type WaterResistance = (typeof waterResistanceOptions.enumValues)[number];

// Special Features Options
export const specialFeatureOptions = pgEnum("special_feature_options", [
	"Anti-Scratch",
	"Anti-Fingerprint",
	"Antibacterial",
	"UV Resistant",
]);
export type SpecialFeatures = (typeof specialFeatureOptions.enumValues)[number];

// IS Standard Options
export const isStandardOptions = pgEnum("is_standard_options", [
	"IS 2046",
	"IS 303",
	"IS 710",
	"IS 5509",
	"IS 12406",
	"IS 14587",
	"IS 848",
	"IS 1328",
]);
export type IS_Standards = (typeof isStandardOptions.enumValues)[number];

// Fire Ratings Options
export const fireRatingOptions = pgEnum("fire_ratings_options", [
	"BS 476-7 Class 1",
	"BS 476-7 Class 2",
	"BS 476 Class 0",
	"EN 13501-1 B-s1,d0",
	"EN 13501-1 C-s2,d0",
]);
export type FireRatings = (typeof fireRatingOptions.enumValues)[number];

// Emission Class Options
export const emissionClassOptions = pgEnum("emission_class_options", ["E1", "E2"]);
export type EmissionClasses = (typeof emissionClassOptions.enumValues)[number];

// Face Veneer Options
export const faceVeneerOptions = pgEnum("face_veneer_options", ["Gurjan", "Beech", "Okoume"]);
export type FaceVeneers = (typeof faceVeneerOptions.enumValues)[number];

// Appearance Grade Options
export const appearanceGradeOptions = pgEnum("appearance_grade_options", ["AA", "AB", "BB"]);
export type AppearanceGrades = (typeof appearanceGradeOptions.enumValues)[number];

// Bending Class Options
export const bendingClassOptions = pgEnum("bending_class_options", [
	"F10",
	"F20",
	"F30",
	"F40",
	"F50",
]);
export type BendingClasses = (typeof bendingClassOptions.enumValues)[number];

// Veneer Cut Options
export const veneerCutOptions = pgEnum("veneer_cut_options", [
	"Crown (Flat)",
	"Quarter",
	"Rotary",
	"Rift",
	"Half-Round",
]);
export type VeneerCuts = (typeof veneerCutOptions.enumValues)[number];

// Natural or Recon Options
export const naturalOrReconOptions = pgEnum("natural_or_recon_options", ["Natural", "Recon"]);
export type NaturalOrRecon = (typeof naturalOrReconOptions.enumValues)[number];

// Decorated Sides Options
export const decoratedSidesOptions = pgEnum("decorated_sides_options", ["None", "One", "Both"]);
export type DecoratedSides = (typeof decoratedSidesOptions.enumValues)[number];

// Backing Options
export const backingOptions = pgEnum("backing_options", [
	"None",
	"Paper",
	"Fleece",
	"Fabric",
	"Fibre",
	"Translucent",
	"Self-Adhesive",
]);
export type Backings = (typeof backingOptions.enumValues)[number];

// Chip Size Options
export const chipSizeOptions = pgEnum("chip_size_options", ["15 x 15 mm", "25 x 25 mm"]);
export type ChipSizes = (typeof chipSizeOptions.enumValues)[number];

// Underlay Options
export const underlayOptions = pgEnum("underlay_options", ["None", "IXPE"]);
export type Underlay = (typeof underlayOptions.enumValues)[number];

// Lock Type Options
export const lockTypeOptions = pgEnum("lock_type_options", ["Click", "Glue down"]);
export type LockType = (typeof lockTypeOptions.enumValues)[number];

// Size Options
export const sizeOptions = pgEnum("size_options", ["Standard"]);
export type Sizes = (typeof sizeOptions.enumValues)[number];

// Overlay Options
export const overlayOptions = pgEnum("overlay_options", ["Full", "Half", "Inset"]);
export type Overlays = (typeof overlayOptions.enumValues)[number];

// Laminate Types
export const laminateTypes = pgEnum("laminate_types", [
	"Veneer",
	"Laminates (HPL)",
	"PVC Laminates",
	"Acrylic Laminates",
	"Inner Laminates",
	"Printed Laminates",
]);
export type LaminateTypes = (typeof laminateTypes.enumValues)[number];

// Louver Types
export const louverTypes = pgEnum("louver_types", [
	"Charcoal Louvers",
	"Fluted Laminates",
	"Fluted Acrylic",
	"Fluted PVC",
	"WPC Louvers",
	"MDF",
	"3D HDHMR Louvers",
	"Flexi Louvers",
]);
export type LouverTypes = (typeof louverTypes.enumValues)[number];

// Panel Types
export const panelTypes = pgEnum("panel_types", [
	"Charcoal Paneling",
	"Textured PVC",
	"Stone Veneers",
	"PU Stone",
	"Clay Sheet",
	"3D MDF",
	"Mosaics",
	"Clads",
]);
export type PanelTypes = (typeof panelTypes.enumValues)[number];

// Ply Types
export const plyTypes = pgEnum("ply_types", [
	"Plywood",
	"MDF Board",
	"HDHMR",
	"BWP Ply",
	"Marine Board",
	"Marine Ply",
]);
export type PlyTypes = (typeof plyTypes.enumValues)[number];

// Bend Options
export const bendOptions = pgEnum("bend_options", [
	"non-bendable",
	"semi-bendable",
	"90-degree-bendable",
]);
export type BendOptions = (typeof bendOptions.enumValues)[number];
