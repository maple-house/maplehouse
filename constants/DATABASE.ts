// Account roles
export const ACCOUNT_ROLES = ["admin", "partner"] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];

// Files table status column values
export const FILE_STATUSES = ["uploaded", "processing", "ready", "failed"] as const;
export type FileStatus = (typeof FILE_STATUSES)[number];

// Product variant media purpose
export const VARIANT_MEDIA_PURPOSE = [
	"thumbnail",
	"main",
	"swatch",
	"render",
	"info",
	"gallery",
	"document",
] as const;
export type VariantMediaPurpose = (typeof VARIANT_MEDIA_PURPOSE)[number];

// Price sheet versions status
export const PRICE_SHEET_VERSIONS_STATUSES = [
	"draft",
	"published",
	"superseded",
	"discarded",
] as const;
export type PriceSheetVersionsStatus = (typeof PRICE_SHEET_VERSIONS_STATUSES)[number];

// Requirements status
export const REQUIREMENT_STATUSES = [
	"editable",
	"checking",
	"ready",
	"locked",
	"in_review",
	"ordered",
	"closed",
] as const;
export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number];

// Stock checks status
export const STOCK_CHECK_STATUSES = ["waiting", "answered", "void"] as const;
export type StockCheckStatus = (typeof STOCK_CHECK_STATUSES)[number];

// Proformas status
export const PROFORMA_STATUSES = [
	"open",
	"cancelled",
	"expired",
	"payment_marked",
	"in_review",
	"paid",
	"closed",
] as const;
export type ProformaStatus = (typeof PROFORMA_STATUSES)[number];

// Direct docs kind
export const DIRECT_DOC_KINDS = ["quotation", "sale"] as const;
export type DirectDocKind = (typeof DIRECT_DOC_KINDS)[number];

// Direct docs status, per kind
export const DIRECT_DOC_STATUSES = {
	quotation: ["draft", "sent", "accepted", "expired", "replaced", "cancelled"],
	sale: ["draft", "ready", "payment_marked", "in_review", "paid", "closed", "cancelled"],
} as const;
export type DirectDocStatus = (typeof DIRECT_DOC_STATUSES)[DirectDocKind][number];

// Payment method
export const PAYMENT_METHODS = ["bank", "cash"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

// Payment collected by
export const PAYMENT_COLLECTORS = ["maple_house", "distributor"] as const;
export type PaymentCollector = (typeof PAYMENT_COLLECTORS)[number];

// Payment status
export const PAYMENT_STATUSES = ["marked", "review", "verified", "closed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

// Orders status
export const ORDER_STATUSES = ["confirmed", "part_dispatched", "dispatched", "delivered"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Orders earnings status
export const EARNINGS_STATUSES = ["provisional", "locked", "settled"] as const;
export type EarningsStatus = (typeof EARNINGS_STATUSES)[number];

// Order change requests status
export const ORDER_CHANGE_REQUEST_STATUSES = ["open", "approved", "rejected"] as const;
export type OrderChangeRequestStatus = (typeof ORDER_CHANGE_REQUEST_STATUSES)[number];

// Order replacements status
export const ORDER_REPLACEMENT_STATUSES = ["open", "delivered", "cancelled"] as const;
export type OrderReplacementStatus = (typeof ORDER_REPLACEMENT_STATUSES)[number];

// Number formats kind
export const NUMBER_FORMAT_KINDS = ["invoice", "credit_note"] as const;
export type NumberFormatKind = (typeof NUMBER_FORMAT_KINDS)[number];

// Refunds status
export const REFUND_STATUSES = ["scheduled", "refunded"] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

// Distributor remittances status
export const REMITTANCE_STATUSES = [
	"pending",
	"part_received",
	"received",
	"reconciled",
	"disputed",
] as const;
export type RemittanceStatus = (typeof REMITTANCE_STATUSES)[number];

// Settlements method
export const SETTLEMENT_METHODS = ["neft", "cash"] as const;
export type SettlementMethod = (typeof SETTLEMENT_METHODS)[number];

// Messages channel
export const MESSAGE_CHANNELS = ["email", "whatsapp"] as const;
export type MessageChannel = (typeof MESSAGE_CHANNELS)[number];

// Messages status
export const MESSAGE_STATUSES = ["waiting", "sent", "delivered", "failed", "unknown"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

// Templates that carry a secret: sent directly, never stored in messages
export const SECRET_TEMPLATES = [
	"login_code",
	"mobile_code",
	"invite",
	"password_reset",
	"pin_reset",
] as const;

// The only tables whose rows the app may delete (no z_no_delete trigger, and DELETE granted to maple_app).
export const DELETABLE: readonly string[] = [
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

// History action
export type HistoryAction = "insert" | "update" | "delete";
