export type UserRole = "CUSTOMER" | "OPS_ADMIN" | "SUPER_ADMIN";

export interface ApiResponse<T> {
  ok: boolean;
  data: T | null;
  error: string;
  timestamp: string;
}

export interface User {
  user_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  company_id: string;
  status: "ACTIVE" | "SUSPENDED" | "PENDING";
  created_at: string;
  last_login_at: string;
}

export interface Company {
  company_id: string;
  company_name: string;
  gstin: string;
  industry: string;
  city: string;
  state: string;
  primary_categories: string;
  billing_address: string;
  referral_code: string;
  referred_by: string;
  plan_id: string;
  subscription_status: string;
  created_at: string;
}

export interface Plan {
  plan_id: string;
  name: string;
  monthly_price_inr: number;
  annual_price_inr: number;
  rfq_limit_monthly: number;
  txn_fee_pct: number;
  savings_fee_pct: number;
  features_json: string;
  is_active: boolean | string;
}

export interface PublicSettings {
  company_legal_name: string;
  support_email: string;
  whatsapp_number: string;
  upi_id: string;
  bank_details_text: string;
  gst_rate_pct: number;
  supplier_report_fee_inr: number;
  social_linkedin: string;
  social_x: string;
  social_youtube: string;
}

export interface PublicConfig {
  plans: Plan[];
  settings: PublicSettings;
}

export interface Subscription {
  subscription_id: string;
  company_id: string;
  plan_id: string;
  billing_cycle: "MONTHLY" | "ANNUAL";
  start_date: string;
  end_date: string;
  rfqs_used_cycle: number;
  status: "TRIAL" | "ACTIVE" | "PAST_DUE" | "CANCELLED";
  updated_at: string;
}

export interface Invoice {
  invoice_id: string;
  invoice_number: string;
  company_id: string;
  type: "SUBSCRIPTION" | "TXN_FEE" | "SAVINGS_FEE" | "REPORT";
  reference_id: string;
  subtotal_inr: number;
  gst_inr: number;
  total_inr: number;
  status: "UNPAID" | "VERIFICATION_PENDING" | "PAID" | "VOID";
  payment_ref: string;
  proof_file_url: string;
  due_date: string;
  paid_at: string;
  verified_by: string;
}

export interface Supplier {
  supplier_id: string;
  company_name: string;
  gstin: string;
  contact_name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  categories: string;
  certifications: string;
  is_verified: boolean | string;
  is_sponsored: boolean | string;
  owner_company_id: string;
  reliability_score: number;
  avg_response_hours: number;
  created_at: string;
  match_score?: number;
}

export type RfqStatus =
  | "DRAFT"
  | "OPEN"
  | "QUOTES_RECEIVED"
  | "EVALUATING"
  | "PO_ISSUED"
  | "COMPLETED"
  | "CANCELLED";

export interface Rfq {
  rfq_id: string;
  rfq_code: string;
  company_id: string;
  created_by: string;
  assigned_operator_id: string;
  title: string;
  category: string;
  raw_input: string;
  delivery_city: string;
  required_by_date: string;
  budget_inr: number;
  ai_gaps_json: string;
  attachment_url: string;
  status: RfqStatus;
  deadline_at: string;
  sla_due_at: string;
  created_at: string;
}

export interface RfqItem {
  item_id: string;
  rfq_id: string;
  line_no: number;
  item_name: string;
  specifications: string;
  quantity: number;
  uom: string;
  target_unit_price_inr: number;
  benchmark_unit_price_inr: number;
}

export interface RfqSupplierMapping {
  mapping_id: string;
  rfq_id: string;
  supplier_id: string;
  dispatch_status: "SHORTLISTED" | "SENT" | "RESPONDED" | "DECLINED" | "NO_RESPONSE";
  sent_at: string;
  followup_count: number;
  last_followup_at: string;
  supplier?: Supplier | null;
}

export interface QuoteItem {
  q_item_id: string;
  quote_id: string;
  rfq_item_id: string;
  offered_spec: string;
  unit_price_inr: number;
  gst_pct: number;
  line_total_inr: number;
  compliance_flag: "COMPLIANT" | "DEVIATION" | "NON_COMPLIANT";
  deviation_note: string;
}

export interface Quotation {
  quote_id: string;
  rfq_id: string;
  supplier_id: string;
  quote_ref: string;
  subtotal_inr: number;
  packing_freight_inr: number;
  gst_total_inr: number;
  total_landed_cost_inr: number;
  payment_terms: string;
  delivery_days: number;
  warranty_months: number;
  compliance_status: "COMPLIANT" | "PARTIAL_DEVIATION" | "NON_COMPLIANT";
  compliance_notes: string;
  value_score: number;
  negotiation_brief: string;
  quote_file_url: string;
  status: "SUBMITTED" | "VERIFIED" | "SHORTLISTED" | "AWARDED" | "REJECTED";
  created_at: string;
  supplier?: Supplier | null;
  items: QuoteItem[];
}

export interface PurchaseOrder {
  po_id: string;
  po_number: string;
  rfq_id: string;
  quote_id: string;
  company_id: string;
  supplier_id: string;
  supplier_name?: string;
  po_value_inr: number;
  baseline_cost_inr: number;
  verified_savings_inr: number;
  status:
    | "DRAFT"
    | "APPROVED_ISSUED"
    | "ACKNOWLEDGED"
    | "IN_TRANSIT"
    | "DELIVERED"
    | "CLOSED"
    | "DISPUTED";
  expected_delivery_date: string;
  actual_delivery_date: string;
  po_pdf_url: string;
  approved_by: string;
  approved_at: string;
  buyer_rating: number | string;
  delivery_notes: string;
}

export interface RfqWorkspace {
  rfq: Rfq;
  company: Company | null;
  items: RfqItem[];
  shortlisted_suppliers: RfqSupplierMapping[];
  quotations: Quotation[];
  purchase_order: PurchaseOrder | null;
}

export interface AiRequirementAnalysis {
  ai_used: boolean;
  fallback_reason?: string;
  suggested_title: string;
  recommended_category: string;
  items: Array<{
    item_name: string;
    specifications: string;
    quantity: number;
    uom: string;
    target_unit_price_inr: number;
    historical_benchmark_unit_price_inr?: number;
  }>;
  missing_specifications: string[];
  inconsistencies: string[];
  recommended_quality_standards: string[];
}

export interface NegotiationBrief {
  ai_used?: boolean;
  recommended_target_total_inr: number;
  potential_savings_inr: number;
  key_leverage_points: string[];
  suggested_counteroffer_message: string;
  non_price_terms_to_negotiate: string[];
}

export interface Lead {
  lead_id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  industry: string;
  monthly_spend_band: string;
  source: string;
  referral_code: string;
  stage: "NEW" | "INTERVIEWED" | "PILOT_RFQ" | "CONVERTED" | "LOST";
  notes: string;
  created_at: string;
}

export interface NotificationOrTicket {
  record_id: string;
  record_type: "NOTIFICATION" | "TICKET";
  company_id: string;
  user_id: string;
  title: string;
  message: string;
  priority: "LOW" | "NORMAL" | "HIGH";
  status: "UNREAD" | "READ" | "OPEN" | "IN_PROGRESS" | "RESOLVED";
  admin_reply: string;
  created_at: string;
}

export interface AuditLog {
  log_id: string;
  timestamp: string;
  actor_user_id: string;
  actor_role: string;
  company_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details_json: string;
}

export interface ErrorLog {
  error_id: string;
  timestamp: string;
  module: string;
  function_name: string;
  error_message: string;
  context_json: string;
  resolved: boolean | string;
}

export interface Expense {
  expense_id: string;
  date: string;
  category: string;
  description: string;
  amount_inr: number;
  payment_mode: string;
  recorded_by: string;
  created_at: string;
}

export interface Campaign {
  campaign_id: string;
  name: string;
  channel: string;
  target_segment: string;
  utm_code: string;
  sent_count: number;
  responses_count: number;
  conversions_count: number;
  status: "ACTIVE" | "PAUSED" | "COMPLETED";
  created_at: string;
}

export interface IntelligenceReport {
  report_id: string;
  company_id: string;
  title: string;
  category: string;
  region: string;
  summary_json: string;
  report_file_url: string;
  fee_inr: number;
  invoice_id: string;
  status: "AWAITING_PAYMENT" | "READY";
  created_at: string;
}

export interface CustomerDashboardSummary {
  kpis: {
    total_rfqs: number;
    active_rfqs: number;
    pending_decisions: number;
    total_pos: number;
    total_po_spend_inr: number;
    verified_savings_inr: number;
    unpaid_invoices_count: number;
    rfqs_used_cycle: number;
    rfq_limit_monthly: number;
  };
  recent_rfqs: Rfq[];
  recent_pos: PurchaseOrder[];
}

export interface AdminDashboardAnalytics {
  kpis: {
    total_customers: number;
    paying_customers: number;
    total_suppliers: number;
    verified_suppliers: number;
    total_rfqs: number;
    total_quotes: number;
    total_pos: number;
    supplier_response_rate_pct: number;
    verified_savings_delivered_inr: number;
    paid_revenue_inr: number;
    total_expenses_inr: number;
    net_margin_inr: number;
    pending_payment_verifications: number;
    total_leads: number;
    unresolved_errors: number;
  };
  pending_invoices: Invoice[];
  recent_rfqs: Rfq[];
  all_companies: Company[];
  all_invoices: Invoice[];
}

export interface AutomationStatus {
  triggers: Array<{ id: string; handler: string; event_type: string }>;
  gmail_sent_today: number;
  gmail_safe_daily_limit: number;
  gemini_configured: boolean;
}
