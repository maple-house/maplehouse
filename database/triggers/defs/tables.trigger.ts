import { KINDS } from "@/constants/KINDS";

// Same-timing triggers run in name order: a_, b_, then the shared y_/z_/zz_ ones.
const row = (table: string, name: string, when: string, fn: string) =>
	`CREATE OR REPLACE TRIGGER ${name} ${when} ON ${table} FOR EACH ROW EXECUTE FUNCTION ${fn}();`;

// Constraint triggers cannot be replaced, so drop and create. They run at commit.
const deferred = (table: string, name: string, when: string, fn: string) => `
DROP TRIGGER IF EXISTS ${name} ON ${table};
CREATE CONSTRAINT TRIGGER ${name} ${when} ON ${table} DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ${fn}();`;

const BI = "BEFORE INSERT";
const BU = "BEFORE UPDATE";
const BIU = "BEFORE INSERT OR UPDATE";
const BIUD = "BEFORE INSERT OR UPDATE OR DELETE";
const AI = "AFTER INSERT";
const AU = "AFTER UPDATE";
const AIU = "AFTER INSERT OR UPDATE";

export const tableTriggers = [
	row("company_profile", "a_rules", BIU, "company_rules"),
	row("accounts", "a_rules", BIU, "accounts_rules"),
	deferred("accounts", "z_sheet", "AFTER INSERT OR UPDATE OF status", "partner_has_sheet"),
	row("admins", "a_rules", BIU, "role_rows_rules"),
	row("partners", "a_rules", BIU, "role_rows_rules"),
	row("partner_bank_accounts", "a_rules", BIU, "bank_rules"),
	row("products", "a_rules", BU, "products_rules"),
	row("product_variants", "a_rules", BU, "variants_row_rules"),
	deferred(
		"product_variants",
		"z_finish",
		"AFTER INSERT OR UPDATE OF status, is_main",
		"variant_finish",
	),
	...KINDS.map((k) => deferred(k.table, "z_finish", AIU, "variant_finish")),
	row("price_sheets", "a_rules", BU, "sheet_rules"),
	row("price_sheet_versions", "a_rules", BIU, "versions_rules"),
	row("price_sheet_brand_distributors", "a_draft", BIUD, "draft_only"),
	row("price_rules", "a_draft", BIUD, "draft_only"),
	row("price_rules", "b_column", BIU, "price_rule_column"),
	row("price_sheet_items", "a_draft", BIUD, "draft_only"),
	row("price_sheet_assignments", "a_rules", BIU, "assignment_rules"),
	deferred("price_sheet_assignments", "z_sheet", "AFTER UPDATE OF ended_at", "partner_has_sheet"),
	row("requirements", "a_rules", BIU, "requirements_rules"),
	row("requirements", "b_void", AU, "requirements_void"),
	row("requirement_items", "a_rules", BIUD, "requirement_items_rules"),
	row("requirement_items", "b_price", AIU, "requirement_items_price"),
	row("requirement_line_overrides", "a_rules", BIUD, "override_rules"),
	row("stock_checks", "a_rules", BU, "checks_rules"),
	row("stock_checks", "a_start", BI, "checks_start"),
	row("stock_checks", "b_fill", AI, "checks_fill"),
	row("stock_check_lines", "a_inside", BI, "need_inside"),
	row("stock_check_lines", "a_rules", BU, "check_lines_rules"),
	row("stock_check_lines", "b_after", AU, "check_lines_after"),
	row("proformas", "a_rules", BU, "proforma_rules"),
	row("proformas", "a_start", BI, "proforma_start"),
	row("proformas", "b_fill", AI, "proforma_fill"),
	row("proformas", "b_unlock", AU, "proforma_unlock"),
	row("proforma_lines", "a_inside", BI, "need_inside"),
	row("proforma_lines", "z_no_change", BU, "no_change"),
	row("direct_docs", "a_rules", BIU, "direct_rules"),
	row("direct_docs", "b_after", AIU, "direct_after"),
	row("direct_lines", "a_rules", BIUD, "direct_line_rules"),
	row("payments", "a_rules", BU, "payment_rules"),
	row("payments", "a_start", BI, "payment_start"),
	row("payments", "b_after", AU, "payment_after"),
	row("orders", "a_inside", BI, "need_inside"),
	row("orders", "a_rules", BU, "orders_rules"),
	row("order_lines", "a_inside", BIU, "need_inside"),
	row("order_change_requests", "a_rules", BIU, "change_request_rules"),
	row("dispatches", "a_rules", BIU, "dispatch_rules"),
	row("dispatch_lines", "a_add", BI, "dispatch_line_add"),
	row("dispatch_lines", "z_no_change", BU, "no_change"),
	row("order_returns", "a_add", BI, "return_add"),
	row("order_returns", "z_no_change", BU, "no_change"),
	row("order_replacements", "a_rules", BIU, "replacement_rules"),
	row("invoices", "a_inside", BI, "need_inside"),
	row("invoices", "z_no_change", BU, "no_change"),
	row("invoice_lines", "a_inside", BI, "need_inside"),
	row("invoice_lines", "z_no_change", BU, "no_change"),
	row("credit_notes", "a_inside", BI, "need_inside"),
	row("credit_notes", "z_no_change", BU, "no_change"),
	row("refunds", "a_rules", BIU, "refund_rules"),
	row("refunds", "b_credit", AU, "make_credit_note"),
	row("distributor_remittances", "a_rules", BIU, "remittance_rules"),
	row("settlements", "a_rules", BIU, "settlement_rules"),
	row("settlement_orders", "a_rules", BIU, "settlement_order_rules"),
].join("\n");
