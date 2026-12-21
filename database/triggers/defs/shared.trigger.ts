// zz_touch, y_history, z_no_delete, z_no_truncate on every table except history.

const TABLES = [
	"states",
	"company_profile",
	"finish_options",
	"dimensions_options",
	"accounts",
	"admins",
	"partners",
	"partner_bank_accounts",
	"categories",
	"product_kinds",
	"brands",
	"collections",
	"products",
	"product_variants",
	"laminate_attributes",
	"edge_band_attributes",
	"louver_attributes",
	"panel_attributes",
	"ply_attributes",
	"hardware_attributes",
	"moulding_attributes",
	"adhesive_attributes",
	"flooring_attributes",
	"product_recommendations",
	"files",
	"variant_media",
	"distributors",
	"distributor_brands",
	"distributor_rates_dlp",
	"price_sheets",
	"price_sheet_versions",
	"price_sheet_brand_distributors",
	"price_rules",
	"price_sheet_items",
	"price_sheet_assignments",
	"customers",
	"requirements",
	"requirement_items",
	"requirement_line_overrides",
	"stock_checks",
	"stock_check_lines",
	"proformas",
	"proforma_lines",
	"direct_docs",
	"direct_lines",
	"payments",
	"orders",
	"order_lines",
	"order_change_requests",
	"dispatches",
	"dispatch_lines",
	"order_returns",
	"order_replacements",
	"number_formats",
	"number_counters",
	"invoices",
	"invoice_lines",
	"credit_notes",
	"refunds",
	"distributor_remittances",
	"settlements",
	"settlement_orders",
	"messages",
];

// The only tables whose rows the app may delete.
const DELETABLE = [
	"product_recommendations",
	"variant_media",
	"distributor_brands",
	"price_sheet_brand_distributors",
	"price_rules",
	"price_sheet_items",
	"requirement_items",
	"requirement_line_overrides",
	"direct_lines",
];

const shared = (t: string) => `
CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON ${t} FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON ${t} FOR EACH ROW EXECUTE FUNCTION write_history();
${DELETABLE.includes(t) ? "" : `CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON ${t} FOR EACH ROW EXECUTE FUNCTION no_change();`}
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON ${t} FOR EACH STATEMENT EXECUTE FUNCTION no_change();`;

export const sharedTriggers = TABLES.map(shared).join("\n");

export const historyTriggers = `
CREATE OR REPLACE TRIGGER z_no_change BEFORE UPDATE OR DELETE ON history FOR EACH ROW EXECUTE FUNCTION history_guard();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON history FOR EACH STATEMENT EXECUTE FUNCTION no_change();
`;
