import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Building2,
  CreditCard,
  FileBarChart2,
  Gift,
  HelpCircle,
  KeyRound,
  Plus,
  Search,
  Upload
} from "lucide-react";
import {
  IntelligenceReport,
  Invoice,
  NotificationOrTicket,
  Subscription,
  Supplier
} from "../../types";
import { PROCUREMENT_CATEGORIES, TARGET_SECTORS, formatINR } from "../../config/constants";
import { api, fileToBase64 } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import {
  Badge,
  EmptyState,
  ErrorAlert,
  Modal,
  PageLoader,
  ShareButtons,
  StatusBadge,
  useToast
} from "../../components/ui/CommonUI";

/* ==========================================================================
   1. VENDORS, BUYER AVL & SUPPLIER INTELLIGENCE REPORTS (/app/vendors)
   ========================================================================== */

export const VendorsAndReportsPage: React.FC = () => {
  const { publicConfig } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<"suppliers" | "reports">("suppliers");
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [reports, setReports] = useState<IntelligenceReport[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add AVL Supplier modal
  const [addOpen, setAddOpen] = useState(false);
  const [supForm, setSupForm] = useState({
    company_name: "",
    gstin: "",
    contact_name: "",
    email: "",
    phone: "",
    city: "",
    state: "",
    categories: PROCUREMENT_CATEGORIES[0] as string,
    certifications: ""
  });
  const [savingSup, setSavingSup] = useState(false);

  // Request Report state
  const [repCat, setRepCat] = useState<string>(PROCUREMENT_CATEGORIES[0]);
  const [repRegion, setRepRegion] = useState("India");
  const [reqRepBusy, setReqRepBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sups, reps] = await Promise.all([
        api.listSuppliers(),
        api.listIntelligenceReports()
      ]);
      setSuppliers(sups);
      setReports(reps);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load suppliers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveAvlSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSup(true);
    try {
      await api.upsertSupplier(supForm);
      showToast("Supplier added to your Approved Vendor List.", "success");
      setAddOpen(false);
      setSupForm({
        company_name: "",
        gstin: "",
        contact_name: "",
        email: "",
        phone: "",
        city: "",
        state: "",
        categories: PROCUREMENT_CATEGORIES[0],
        certifications: ""
      });
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSavingSup(false);
    }
  };

  const handleRequestReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqRepBusy(true);
    try {
      const res = await api.requestIntelligenceReport({ category: repCat, region: repRegion });
      showToast(
        `Report requested! Invoice ${res.invoice.invoice_number} created in Billing.`,
        "success"
      );
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Request failed", "error");
    } finally {
      setReqRepBusy(false);
    }
  };

  if (loading) return <PageLoader label="Loading supplier directory & market reports..." />;
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <ErrorAlert message={error} onRetry={loadAll} />
      </div>
    );
  }

  const filteredSuppliers = suppliers.filter((s) => {
    if (!search.trim()) return true;
    const hay = `${s.company_name} ${s.city} ${s.categories} ${s.certifications}`.toLowerCase();
    return hay.includes(search.trim().toLowerCase());
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Suppliers, Approved Vendor List & Market Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Browse platform-verified suppliers, manage your private AVL, or commission category
            intelligence reports.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("suppliers")}
            className={`px-4 py-2 rounded-lg text-xs font-bold border ${
              tab === "suppliers"
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            Suppliers & AVL ({suppliers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("reports")}
            className={`px-4 py-2 rounded-lg text-xs font-bold border ${
              tab === "reports"
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            Market Reports ({reports.length})
          </button>
        </div>
      </div>

      {tab === "suppliers" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                className="input-field pl-9 py-2 text-xs"
                placeholder="Search supplier, city, category, ISO..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="button" onClick={() => setAddOpen(true)} className="btn-primary text-xs">
              <Plus className="w-4 h-4" /> Add Supplier to Your AVL
            </button>
          </div>

          {filteredSuppliers.length === 0 ? (
            <EmptyState
              icon={<Building2 className="w-6 h-6" />}
              title="No suppliers matched"
              description="Add your trusted suppliers to your private Approved Vendor List (AVL) or clear your filter."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSuppliers.map((s) => (
                <div key={s.supplier_id} className="card-surface p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{s.company_name}</h3>
                    <div className="flex flex-wrap gap-1">
                      {String(s.is_verified).toLowerCase() === "true" && (
                        <Badge variant="success">Verified</Badge>
                      )}
                      {s.owner_company_id && <Badge variant="brand">Your AVL</Badge>}
                      {String(s.is_sponsored).toLowerCase() === "true" && (
                        <Badge variant="warning">Sponsored</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">
                    {s.city}, {s.state} • {s.categories}
                  </p>
                  {s.certifications && (
                    <p className="text-[11px] text-slate-500">Certs: {s.certifications}</p>
                  )}
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-xs text-slate-500">
                    <span>Reliability: {s.reliability_score}/100</span>
                    <span>{s.email}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-6">
          <form
            onSubmit={handleRequestReport}
            className="card-surface p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="label-text">Category</label>
              <select
                className="input-field"
                value={repCat}
                onChange={(e) => setRepCat(e.target.value)}
              >
                {PROCUREMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Region / State</label>
              <input
                className="input-field"
                value={repRegion}
                onChange={(e) => setRepRegion(e.target.value)}
              />
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Standard Report Fee</p>
              <p className="font-mono font-bold text-slate-900 text-sm py-2">
                {formatINR(publicConfig.settings.supplier_report_fee_inr)} + GST
              </p>
            </div>
            <button type="submit" className="btn-primary text-xs" disabled={reqRepBusy}>
              <FileBarChart2 className="w-4 h-4" />
              {reqRepBusy ? "Requesting..." : "Commission Report"}
            </button>
          </form>

          {reports.length === 0 ? (
            <EmptyState
              title="No market reports commissioned yet"
              description="Commission a category benchmark report above to receive supplier reliability and pricing analytics."
            />
          ) : (
            <div className="space-y-4">
              {reports.map((rep) => {
                let parsed: {
                  metrics?: Record<string, unknown>;
                  insights?: { executive_summary?: string; pricing_observations?: string[] };
                } | null = null;
                try {
                  if (rep.summary_json) parsed = JSON.parse(rep.summary_json);
                } catch {
                  parsed = null;
                }
                return (
                  <div key={rep.report_id} className="card-surface p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{rep.title}</h3>
                        <p className="text-xs text-slate-500">
                          Fee: {formatINR(rep.fee_inr)} • Created {String(rep.created_at).slice(0, 10)}
                        </p>
                      </div>
                      <StatusBadge status={rep.status} />
                    </div>
                    {rep.status === "AWAITING_PAYMENT" && (
                      <p className="text-xs text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-200">
                        Complete payment proof submission in <strong>Billing & Plans</strong> to
                        unlock report generation.
                      </p>
                    )}
                    {parsed && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
                        <p className="font-bold text-slate-900">Executive Summary</p>
                        <p>{parsed.insights?.executive_summary}</p>
                        {parsed.insights?.pricing_observations && (
                          <ul className="list-disc pl-5 space-y-0.5">
                            {parsed.insights.pricing_observations.map((obs) => (
                              <li key={obs}>{obs}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Supplier to Approved Vendor List">
        <form onSubmit={handleSaveAvlSupplier} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-text">Supplier Name *</label>
              <input
                className="input-field"
                required
                value={supForm.company_name}
                onChange={(e) => setSupForm({ ...supForm, company_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Email *</label>
              <input
                type="email"
                className="input-field"
                required
                value={supForm.email}
                onChange={(e) => setSupForm({ ...supForm, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Contact Person</label>
              <input
                className="input-field"
                value={supForm.contact_name}
                onChange={(e) => setSupForm({ ...supForm, contact_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Phone</label>
              <input
                className="input-field"
                value={supForm.phone}
                onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">City</label>
              <input
                className="input-field"
                value={supForm.city}
                onChange={(e) => setSupForm({ ...supForm, city: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">State</label>
              <input
                className="input-field"
                value={supForm.state}
                onChange={(e) => setSupForm({ ...supForm, state: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label-text">Category</label>
            <select
              className="input-field"
              value={supForm.categories}
              onChange={(e) => setSupForm({ ...supForm, categories: e.target.value })}
            >
              {PROCUREMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">GSTIN (Optional)</label>
            <input
              className="input-field font-mono uppercase"
              value={supForm.gstin}
              onChange={(e) => setSupForm({ ...supForm, gstin: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={savingSup}>
              {savingSup ? "Saving..." : "Save AVL Supplier"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ==========================================================================
   2. BILLING, SUBSCRIPTIONS & PAYMENT PROOF PAGE (/app/billing)
   ========================================================================== */

export const BillingPage: React.FC = () => {
  const { publicConfig } = useAuth();
  const { showToast } = useToast();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payInstructions, setPayInstructions] = useState({
    upi_id: "",
    bank_details_text: "",
    gst_rate_pct: 18
  });
  const [cycle, setCycle] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Payment proof modal
  const [proofInvoice, setProofInvoice] = useState<Invoice | null>(null);
  const [paymentRef, setPaymentRef] = useState("");
  const [proofFile, setProofFile] = useState<{ base64: string; name: string; mimeType: string } | null>(
    null
  );
  const [submittingProof, setSubmittingProof] = useState(false);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getCustomerBilling();
      setSubscription(res.subscription);
      setInvoices(res.invoices);
      setPayInstructions(res.payment_instructions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load billing");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  const handleGeneratePlanInvoice = async (planId: string) => {
    try {
      const inv = await api.requestSubscriptionInvoice({ plan_id: planId, billing_cycle: cycle });
      showToast(`Proforma Invoice ${inv.invoice_number} generated.`, "success");
      await loadBilling();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create invoice", "error");
    }
  };

  const handleProofFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setProofFile(await fileToBase64(file));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "File read error", "error");
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofInvoice) return;
    setSubmittingProof(true);
    try {
      await api.submitPaymentProof({
        invoice_id: proofInvoice.invoice_id,
        payment_ref: paymentRef,
        proof_base64: proofFile?.base64 || "",
        proof_name: proofFile?.name || "",
        proof_mime: proofFile?.mimeType || ""
      });
      showToast("Payment proof submitted for Super Admin verification.", "success");
      setProofInvoice(null);
      setPaymentRef("");
      setProofFile(null);
      await loadBilling();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Submission failed", "error");
    } finally {
      setSubmittingProof(false);
    }
  };

  if (loading) return <PageLoader label="Loading billing & invoices..." />;
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <ErrorAlert message={error} onRetry={loadBilling} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Subscriptions, Invoices & Fees</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Deterministic GST invoicing with zero gateway surcharges via UPI / NEFT verification.
          </p>
        </div>
        {subscription && (
          <div className="card-surface px-4 py-2.5 flex items-center gap-3">
            <CreditCard className="w-5 h-5 text-brand-600" />
            <div className="text-xs">
              <p className="font-bold text-slate-900">
                Plan: {subscription.plan_id.replace("PLAN_", "")} ({subscription.billing_cycle})
              </p>
              <p className="text-slate-500">
                Ends: {String(subscription.end_date).slice(0, 10)} •{" "}
                <StatusBadge status={subscription.status} />
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Upgrade / Renewal Selector */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Select or Upgrade Plan</h2>
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(["MONTHLY", "ANNUAL"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycle(c)}
                className={`px-3 py-1 rounded-md text-xs font-bold ${
                  cycle === c ? "bg-white shadow-sm text-slate-900" : "text-slate-500"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {publicConfig.plans.map((p) => {
            const amt = cycle === "ANNUAL" ? p.annual_price_inr : p.monthly_price_inr;
            return (
              <div key={p.plan_id} className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-base font-bold text-slate-900">{p.name}</p>
                  <p className="text-xl font-extrabold font-mono text-brand-700 mt-1">
                    {formatINR(amt)}{" "}
                    <span className="text-xs font-normal text-slate-500">+ {payInstructions.gst_rate_pct}% GST</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {p.rfq_limit_monthly} RFQs/mo • {p.txn_fee_pct}% txn • {p.savings_fee_pct}% savings
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleGeneratePlanInvoice(p.plan_id)}
                  className="btn-secondary text-xs w-full"
                >
                  Generate {cycle} Invoice
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Instructions */}
      <div className="p-4 rounded-xl bg-brand-50/70 border border-brand-200 text-xs text-brand-950 space-y-1">
        <p className="font-bold">UPI / Bank Transfer Instructions</p>
        <p>
          <strong>UPI ID:</strong> {payInstructions.upi_id || "Contact Admin for UPI ID"} |{" "}
          <strong>Details:</strong> {payInstructions.bank_details_text}
        </p>
      </div>

      {/* Invoices Table */}
      <div className="card-surface overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-3 px-4">Invoice #</th>
              <th className="py-3 px-4">Type / Ref</th>
              <th className="py-3 px-4 text-right">Subtotal</th>
              <th className="py-3 px-4 text-right">GST</th>
              <th className="py-3 px-4 text-right">Total INR</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                  No invoices generated yet.
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.invoice_id}>
                  <td className="py-3 px-4 font-mono text-xs font-bold">{inv.invoice_number}</td>
                  <td className="py-3 px-4 text-xs">
                    {inv.type} <span className="text-slate-400">({inv.reference_id})</span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs">{formatINR(inv.subtotal_inr)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs">{formatINR(inv.gst_inr)}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold">{formatINR(inv.total_inr)}</td>
                  <td className="py-3 px-4"><StatusBadge status={inv.status} /></td>
                  <td className="py-3 px-4 text-right">
                    {inv.status === "UNPAID" ? (
                      <button
                        type="button"
                        onClick={() => setProofInvoice(inv)}
                        className="btn-primary py-1 px-2.5 text-xs"
                      >
                        Submit Payment Ref
                      </button>
                    ) : (
                      <span className="text-xs font-mono text-slate-500">{inv.payment_ref || "—"}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(proofInvoice)}
        onClose={() => setProofInvoice(null)}
        title={`Submit Payment Proof — ${proofInvoice?.invoice_number || ""}`}
      >
        <form onSubmit={handleSubmitProof} className="space-y-4">
          <p className="text-xs text-slate-600">
            Total Payable: <strong className="font-mono">{formatINR(proofInvoice?.total_inr)}</strong>
          </p>
          <div>
            <label className="label-text">UTR / UPI Transaction Reference *</label>
            <input
              className="input-field font-mono"
              required
              placeholder="e.g., 429108551234"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Screenshot / Receipt (Optional, Max 4 MB)</label>
            <label className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 text-xs cursor-pointer">
              <Upload className="w-4 h-4 text-brand-600" />
              {proofFile ? proofFile.name : "Upload receipt image/PDF"}
              <input type="file" className="hidden" onChange={handleProofFile} />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setProofInvoice(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submittingProof}>
              {submittingProof ? "Submitting..." : "Submit for Verification"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/* ==========================================================================
   3. PROFILE, NOTIFICATIONS, SUPPORT & REFERRALS (/app/account)
   ========================================================================== */

export const AccountSupportPage: React.FC = () => {
  const { company, setCompanyLocal, publicConfig } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    company_name: company?.company_name || "",
    gstin: company?.gstin || "",
    industry: company?.industry || TARGET_SECTORS[0],
    city: company?.city || "",
    state: company?.state || "",
    billing_address: company?.billing_address || ""
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({ current_password: "", new_password: "" });
  const [savingPwd, setSavingPwd] = useState(false);

  const [records, setRecords] = useState<NotificationOrTicket[]>([]);
  const [ticketForm, setTicketForm] = useState({ title: "", message: "", priority: "NORMAL" });
  const [sendingTicket, setSendingTicket] = useState(false);

  const loadRecords = useCallback(async () => {
    try {
      setRecords(await api.listNotificationsAndSupport());
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await api.updateCompanyProfile(profileForm);
      setCompanyLocal(updated);
      showToast("Company profile updated.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePwd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await api.changePassword(pwdForm);
      setPwdForm({ current_password: "", new_password: "" });
      showToast("Password changed successfully.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Password update failed", "error");
    } finally {
      setSavingPwd(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingTicket(true);
    try {
      await api.createSupportTicket(ticketForm);
      setTicketForm({ title: "", message: "", priority: "NORMAL" });
      showToast("Support ticket created.", "success");
      await loadRecords();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Ticket failed", "error");
    } finally {
      setSendingTicket(false);
    }
  };

  const markRead = async (recordId: string) => {
    try {
      await api.updateSupportOrNotification({ record_id: recordId, status: "READ" });
      await loadRecords();
    } catch {
      // Ignore
    }
  };

  const baseUrl = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : "";
  const referralShareUrl = `${baseUrl}#/register?ref=${company?.referral_code || ""}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <h1 className="text-2xl font-extrabold text-slate-900">Profile, Security, Support & Referrals</h1>

      {/* Referral Program Card */}
      {company?.referral_code && (
        <div className="card-surface p-6 bg-gradient-to-r from-brand-50 to-white border-brand-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-brand-700">
              <Gift className="w-4 h-4" /> Partner & Buyer Referral Link
            </div>
            <p className="text-sm font-bold text-slate-900">
              Your Referral Code: <span className="font-mono text-brand-700">{company.referral_code}</span>
            </p>
            <p className="text-xs text-slate-600 font-mono break-all">{referralShareUrl}</p>
          </div>
          <ShareButtons
            title="Automate your industrial & SME procurement on PIaaS"
            shareUrl={referralShareUrl}
            whatsappNumber={publicConfig.settings.whatsapp_number}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Profile */}
        <form onSubmit={handleSaveProfile} className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Company Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-text">Company Name</label>
              <input
                className="input-field"
                value={profileForm.company_name}
                onChange={(e) => setProfileForm({ ...profileForm, company_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">GSTIN</label>
              <input
                className="input-field font-mono uppercase"
                value={profileForm.gstin}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, gstin: e.target.value.toUpperCase() })
                }
              />
            </div>
            <div>
              <label className="label-text">City</label>
              <input
                className="input-field"
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">State</label>
              <input
                className="input-field"
                value={profileForm.state}
                onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label-text">Billing / Delivery Address</label>
            <input
              className="input-field"
              value={profileForm.billing_address}
              onChange={(e) => setProfileForm({ ...profileForm, billing_address: e.target.value })}
            />
          </div>
          <button type="submit" className="btn-primary text-xs" disabled={savingProfile}>
            {savingProfile ? "Saving..." : "Save Company Profile"}
          </button>
        </form>

        {/* Password Change */}
        <form onSubmit={handleChangePwd} className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-brand-600" /> Security & Password
          </h2>
          <div>
            <label className="label-text">Current Password</label>
            <input
              type="password"
              className="input-field"
              required
              value={pwdForm.current_password}
              onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">New Password (Min 8 chars)</label>
            <input
              type="password"
              minLength={8}
              className="input-field"
              required
              value={pwdForm.new_password}
              onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
            />
          </div>
          <button type="submit" className="btn-secondary text-xs" disabled={savingPwd}>
            {savingPwd ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      {/* Notifications & Support */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
            <Bell className="w-5 h-5 text-brand-600" /> Notifications & Alerts
          </h2>
          {records.filter((r) => r.record_type === "NOTIFICATION").length === 0 ? (
            <p className="text-xs text-slate-500">No alerts right now.</p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {records
                .filter((r) => r.record_type === "NOTIFICATION")
                .map((n) => (
                  <div key={n.record_id} className="p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{n.title}</span>
                      <StatusBadge status={n.status} />
                    </div>
                    <p className="text-slate-600">{n.message}</p>
                    {n.status === "UNREAD" && (
                      <button
                        type="button"
                        onClick={() => markRead(n.record_id)}
                        className="text-brand-600 font-semibold hover:underline"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-brand-600" /> Support Desk
          </h2>
          <form onSubmit={handleCreateTicket} className="space-y-3">
            <input
              className="input-field text-xs"
              required
              placeholder="Ticket subject (e.g., RFQ specification assistance)"
              value={ticketForm.title}
              onChange={(e) => setTicketForm({ ...ticketForm, title: e.target.value })}
            />
            <textarea
              className="input-field text-xs min-h-[70px]"
              required
              placeholder="Describe how our procurement ops team can help..."
              value={ticketForm.message}
              onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
            />
            <button type="submit" className="btn-primary text-xs" disabled={sendingTicket}>
              {sendingTicket ? "Submitting..." : "Submit Support Ticket"}
            </button>
          </form>

          <div className="space-y-2 pt-2">
            {records
              .filter((r) => r.record_type === "TICKET")
              .map((t) => (
                <div key={t.record_id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="font-bold text-slate-900">{t.title}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-slate-600">{t.message}</p>
                  {t.admin_reply && (
                    <p className="text-brand-800 bg-brand-50 p-2 rounded mt-1">
                      <strong>Support Reply:</strong> {t.admin_reply}
                    </p>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
