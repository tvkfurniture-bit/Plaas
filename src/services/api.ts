import * as XLSX from "xlsx";
import {
  AdminDashboardAnalytics,
  AiRequirementAnalysis,
  ApiResponse,
  AuditLog,
  AutomationStatus,
  Campaign,
  Company,
  CustomerDashboardSummary,
  ErrorLog,
  Expense,
  IntelligenceReport,
  Invoice,
  Lead,
  NegotiationBrief,
  NotificationOrTicket,
  PublicConfig,
  PurchaseOrder,
  Quotation,
  Rfq,
  RfqWorkspace,
  Subscription,
  Supplier,
  User
} from "../types";
import { APP_META, getGasApiUrl } from "../config/constants";

function getStoredToken(): string {
  try {
    return localStorage.getItem(APP_META.storageKeys.token) || "";
  } catch {
    return "";
  }
}

export async function callGasApi<T>(
  action: string,
  payload: Record<string, unknown> = {},
  tokenOverride?: string
): Promise<T> {
  const apiUrl = getGasApiUrl();
  if (!apiUrl) {
    throw new Error(
      "Google Apps Script Web App URL is not configured. Set VITE_GAS_API_URL or configure the Backend URL in the footer connection dialog."
    );
  }

  const token = tokenOverride !== undefined ? tokenOverride : getStoredToken();

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    redirect: "follow",
    body: JSON.stringify({
      action,
      token,
      payload
    })
  });

  if (!response.ok) {
    throw new Error(`Backend network error (HTTP ${response.status}).`);
  }

  const json = (await response.json()) as ApiResponse<T>;
  if (!json.ok) {
    throw new Error(json.error || "Request failed on backend.");
  }

  return json.data as T;
}

export async function checkGasHealth(customUrl?: string): Promise<{
  status: string;
  app: string;
  db_initialized: boolean;
  gemini_configured: boolean;
}> {
  const url = (customUrl || getGasApiUrl()).trim();
  if (!url) throw new Error("Backend URL is empty.");
  const separator = url.includes("?") ? "&" : "?";
  const res = await fetch(`${url}${separator}action=health`, {
    method: "GET",
    redirect: "follow"
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "Health check failed.");
  return json.data;
}

export function fileToBase64(file: File): Promise<{
  base64: string;
  name: string;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    if (file.size > APP_META.maxUploadBytes) {
      reject(new Error(`File "${file.name}" exceeds the 4 MB maximum upload limit.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve({
        base64,
        name: file.name,
        mimeType: file.type || "application/octet-stream"
      });
    };
    reader.onerror = () => reject(new Error("Failed to read selected file."));
    reader.readAsDataURL(file);
  });
}

/**
 * Parses Excel (.xlsx/.xls) or CSV quotation files completely in the browser
 * into clean CSV text so AI or human reviewers can extract line items with zero server cost.
 */
export async function parseSpreadsheetToText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const chunks: string[] = [];
  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
    if (csv.trim()) {
      chunks.push(`--- Sheet: ${sheetName} ---\n${csv}`);
    }
  });
  return chunks.join("\n\n").slice(0, 12000);
}

/* ---------- Domain API Service Methods ---------- */

export const api = {
  // Public
  getPublicConfig: () => callGasApi<PublicConfig>("publicConfig", {}, ""),
  submitLead: (payload: Record<string, unknown>) =>
    callGasApi<{ lead_id: string; submitted: boolean }>("submitLead", payload, ""),

  // Auth & Profile
  register: (payload: Record<string, unknown>) =>
    callGasApi<{ token: string; user: User; company: Company }>("register", payload, ""),
  login: (payload: { email: string; password: string; scope?: "CUSTOMER" | "ADMIN" }) =>
    callGasApi<{ token: string; user: User; company: Company | null }>("login", payload, ""),
  logout: () => callGasApi<{ logged_out: boolean }>("logout", {}),
  me: () => callGasApi<{ user: User; company: Company | null }>("me"),
  changePassword: (payload: { current_password: string; new_password: string }) =>
    callGasApi<{ updated: boolean }>("changePassword", payload),
  updateCompanyProfile: (payload: Record<string, unknown>) =>
    callGasApi<Company>("updateCompanyProfile", payload),

  // Customer Dashboards & Billing
  getCustomerDashboard: () => callGasApi<CustomerDashboardSummary>("customerDashboard"),
  getCustomerBilling: () =>
    callGasApi<{
      company: Company;
      subscription: Subscription | null;
      plan: Record<string, unknown> | null;
      invoices: Invoice[];
      payment_instructions: { upi_id: string; bank_details_text: string; gst_rate_pct: number };
    }>("customerBilling"),
  requestSubscriptionInvoice: (payload: { plan_id: string; billing_cycle: "MONTHLY" | "ANNUAL" }) =>
    callGasApi<Invoice>("requestSubscriptionInvoice", payload),
  submitPaymentProof: (payload: Record<string, unknown>) =>
    callGasApi<Invoice>("submitPaymentProof", payload),

  // Suppliers & Buyer AVL
  listSuppliers: (filters: Record<string, unknown> = {}) =>
    callGasApi<Supplier[]>("listSuppliers", filters),
  upsertSupplier: (payload: Record<string, unknown>) =>
    callGasApi<Supplier>("upsertSupplier", payload),

  // Procurement Lifecycle
  analyzeRequirement: (payload: { raw_input: string; category: string; delivery_city?: string }) =>
    callGasApi<AiRequirementAnalysis>("analyzeRequirement", payload),
  createRfq: (payload: Record<string, unknown>) =>
    callGasApi<{ rfq: Rfq; items: unknown[] }>("createRfq", payload),
  listRfqs: (filters: Record<string, unknown> = {}) => callGasApi<Rfq[]>("listRfqs", filters),
  getRfqWorkspace: (rfq_id: string) => callGasApi<RfqWorkspace>("getRfqWorkspace", { rfq_id }),
  matchSuppliers: (rfq_id: string) => callGasApi<Supplier[]>("matchSuppliers", { rfq_id }),
  shortlistSuppliers: (payload: { rfq_id: string; supplier_ids: string[] }) =>
    callGasApi<{ added: number }>("shortlistSuppliers", payload),
  dispatchRfq: (payload: { rfq_id: string; confirmed: boolean }) =>
    callGasApi<{ sent_count: number; failures: Array<{ supplier?: string; reason: string }> }>(
      "dispatchRfq",
      payload
    ),
  extractQuoteAi: (payload: Record<string, unknown>) =>
    callGasApi<{ ai_used: boolean; fallback_reason: string; extracted: Record<string, unknown> | null }>(
      "extractQuoteAi",
      payload
    ),
  submitQuotation: (payload: Record<string, unknown>) =>
    callGasApi<{ quotation: Quotation; items: unknown[] }>("submitQuotation", payload),
  generateNegotiationBrief: (quote_id: string) =>
    callGasApi<NegotiationBrief>("generateNegotiationBrief", { quote_id }),
  issuePurchaseOrder: (payload: Record<string, unknown>) =>
    callGasApi<PurchaseOrder>("issuePurchaseOrder", payload),
  listPurchaseOrders: () => callGasApi<PurchaseOrder[]>("listPurchaseOrders"),
  updatePoDelivery: (payload: Record<string, unknown>) =>
    callGasApi<PurchaseOrder>("updatePoDelivery", payload),

  // Intelligence Reports & Support
  requestIntelligenceReport: (payload: { category: string; region: string }) =>
    callGasApi<{ report: IntelligenceReport; invoice: Invoice }>("requestIntelligenceReport", payload),
  listIntelligenceReports: () => callGasApi<IntelligenceReport[]>("listIntelligenceReports"),
  listNotificationsAndSupport: () =>
    callGasApi<NotificationOrTicket[]>("listNotificationsAndSupport"),
  createSupportTicket: (payload: { title: string; message: string; priority?: string }) =>
    callGasApi<NotificationOrTicket>("createSupportTicket", payload),
  updateSupportOrNotification: (payload: Record<string, unknown>) =>
    callGasApi<NotificationOrTicket>("updateSupportOrNotification", payload),

  // Admin & Operations
  getAdminDashboard: () => callGasApi<AdminDashboardAnalytics>("adminDashboard"),
  assignRfqOperator: (payload: { rfq_id: string; assigned_operator_id: string; sla_due_at?: string }) =>
    callGasApi<Rfq>("assignRfqOperator", payload),
  listLeads: () => callGasApi<Lead[]>("listLeads"),
  updateLeadStage: (payload: { lead_id: string; stage: string; notes: string }) =>
    callGasApi<Lead>("updateLeadStage", payload),
  listExpenses: () => callGasApi<Expense[]>("listExpenses"),
  addExpense: (payload: Record<string, unknown>) => callGasApi<Expense>("addExpense", payload),
  listCampaigns: () => callGasApi<Campaign[]>("listCampaigns"),
  upsertCampaign: (payload: Record<string, unknown>) => callGasApi<Campaign>("upsertCampaign", payload),
  listLogs: () => callGasApi<{ audit_logs: AuditLog[]; error_logs: ErrorLog[] }>("listLogs"),
  resolveErrorLog: (error_id: string) => callGasApi<ErrorLog>("resolveErrorLog", { error_id }),
  getAutomationStatus: () => callGasApi<AutomationStatus>("automationStatus"),
  runAutomationJob: (job_name: string) =>
    callGasApi<Record<string, unknown>>("runAutomationJob", { job_name }),

  // Super Admin
  verifyInvoicePayment: (payload: { invoice_id: string; approve: boolean; reason?: string }) =>
    callGasApi<Invoice>("verifyInvoicePayment", payload),
  updateSystemSettings: (payload: Record<string, unknown>) =>
    callGasApi<PublicConfig>("updateSystemSettings", payload),
  createAdminAccount: (payload: { email: string; password: string; full_name: string; role: string }) =>
    callGasApi<{ user_id: string; email: string; role: string }>("createAdminAccount", payload)
};
