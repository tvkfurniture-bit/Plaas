import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Megaphone,
  Plus,
  Search,
  Users
} from "lucide-react";
import {
  Campaign,
  Company,
  Expense,
  Invoice,
  Lead,
  Rfq,
  Supplier
} from "../../types";
import { PROCUREMENT_CATEGORIES, TARGET_SECTORS, formatINR } from "../../config/constants";
import { api } from "../../services/api";
import {
  Badge,
  ErrorAlert,
  Modal,
  PageLoader,
  StatusBadge,
  useToast
} from "../../components/ui/CommonUI";

type OpsTab = "rfqs" | "suppliers" | "customers_leads" | "finance_campaigns";

export const AdminOperations: React.FC = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<OpsTab>("rfqs");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [rfqs, setRfqs] = useState<Rfq[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  // Live search & filters
  const [rfqSearch, setRfqSearch] = useState("");
  const [rfqStatusFilter, setRfqStatusFilter] = useState("");
  const [supSearch, setSupSearch] = useState("");
  const [leadSearch, setLeadSearch] = useState("");
  const [leadStageFilter, setLeadStageFilter] = useState("");

  // Operator assignment modal
  const [assignRfq, setAssignRfq] = useState<Rfq | null>(null);
  const [operatorInput, setOperatorInput] = useState("");

  // Lead edit modal
  const [editLead, setEditLead] = useState<Lead | null>(null);
  const [leadStageInput, setLeadStageInput] = useState("NEW");
  const [leadNotesInput, setLeadNotesInput] = useState("");

  // Supplier modal
  const [supModalOpen, setSupModalOpen] = useState(false);
  const [supForm, setSupForm] = useState({
    supplier_id: "",
    company_name: "",
    gstin: "",
    contact_name: "",
    email: "",
    phone: "",
    city: "",
    state: "",
    categories: PROCUREMENT_CATEGORIES[0] as string,
    certifications: "",
    is_verified: true,
    is_sponsored: false,
    reliability_score: 80
  });

  // Expense form
  const [expForm, setExpForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    category: "Operations",
    description: "",
    amount_inr: "",
    payment_mode: "UPI/Bank"
  });

  // Campaign form
  const [cmpForm, setCmpForm] = useState({
    name: "",
    channel: "Email / LinkedIn",
    target_segment: TARGET_SECTORS[0] as string,
    utm_code: "",
    sent_count: 0,
    responses_count: 0,
    conversions_count: 0
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dash, rfqList, supList, leadList, expList, cmpList] = await Promise.all([
        api.getAdminDashboard(),
        api.listRfqs(),
        api.listSuppliers(),
        api.listLeads(),
        api.listExpenses(),
        api.listCampaigns()
      ]);
      setCompanies(dash.all_companies);
      setInvoices(dash.all_invoices);
      setRfqs(rfqList);
      setSuppliers(supList);
      setLeads(leadList);
      setExpenses(expList);
      setCampaigns(cmpList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load operations data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAssignOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignRfq) return;
    try {
      await api.assignRfqOperator({
        rfq_id: assignRfq.rfq_id,
        assigned_operator_id: operatorInput.trim()
      });
      showToast("Operator assigned to RFQ.", "success");
      setAssignRfq(null);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Assignment failed", "error");
    }
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.upsertSupplier(supForm);
      showToast("Supplier saved in Master Directory.", "success");
      setSupModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    }
  };

  const handleSaveLeadEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLead) return;
    try {
      await api.updateLeadStage({
        lead_id: editLead.lead_id,
        stage: leadStageInput,
        notes: leadNotesInput
      });
      showToast("Lead stage & interview notes saved.", "success");
      setEditLead(null);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lead update failed", "error");
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addExpense({ ...expForm, amount_inr: Number(expForm.amount_inr) });
      setExpForm({
        date: new Date().toISOString().slice(0, 10),
        category: "Operations",
        description: "",
        amount_inr: "",
        payment_mode: "UPI/Bank"
      });
      showToast("Operating expense recorded.", "success");
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add expense", "error");
    }
  };

  const handleAddCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.upsertCampaign(cmpForm);
      setCmpForm({
        name: "",
        channel: "Email / LinkedIn",
        target_segment: TARGET_SECTORS[0],
        utm_code: "",
        sent_count: 0,
        responses_count: 0,
        conversions_count: 0
      });
      showToast("Campaign saved.", "success");
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Campaign save failed", "error");
    }
  };

  if (loading) return <PageLoader label="Loading Admin Operations..." />;
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <ErrorAlert message={error} onRetry={loadAll} />
      </div>
    );
  }

  const filteredRfqs = rfqs.filter((r) => {
    if (rfqStatusFilter && r.status !== rfqStatusFilter) return false;
    if (rfqSearch.trim()) {
      const q = rfqSearch.trim().toLowerCase();
      return (
        r.rfq_code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.delivery_city.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredSuppliers = suppliers.filter((s) => {
    if (!supSearch.trim()) return true;
    const q = supSearch.trim().toLowerCase();
    return `${s.company_name} ${s.city} ${s.categories} ${s.email}`.toLowerCase().includes(q);
  });

  const filteredLeads = leads.filter((l) => {
    if (leadStageFilter && l.stage !== leadStageFilter) return false;
    if (leadSearch.trim()) {
      const q = leadSearch.trim().toLowerCase();
      return `${l.company_name} ${l.contact_name} ${l.email} ${l.notes}`.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Operations & Commercial Hub</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage RFQ task allocation, verify suppliers, track the 50-company pilot funnel, and
            reconcile expenses.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-1">
        {(
          [
            ["rfqs", `RFQs & Tasks (${rfqs.length})`, ClipboardList],
            ["suppliers", `Supplier Master (${suppliers.length})`, Building2],
            ["customers_leads", `Customers & Leads (${companies.length}/${leads.length})`, Users],
            ["finance_campaigns", "Invoices, Expenses & Campaigns", IndianRupee]
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border whitespace-nowrap ${
              tab === id
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* TAB 1: RFQs & TASK ALLOCATION */}
      {tab === "rfqs" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                className="input-field pl-9 py-2 text-xs"
                placeholder="Search RFQ code, title, category, city..."
                value={rfqSearch}
                onChange={(e) => setRfqSearch(e.target.value)}
              />
            </div>
            <select
              className="input-field py-2 text-xs sm:w-48"
              value={rfqStatusFilter}
              onChange={(e) => setRfqStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">DRAFT</option>
              <option value="OPEN">OPEN</option>
              <option value="EVALUATING">EVALUATING</option>
              <option value="PO_ISSUED">PO_ISSUED</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
          <div className="card-surface overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Title & Category</th>
                  <th className="py-3 px-4">Company ID</th>
                  <th className="py-3 px-4">Assigned Operator</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRfqs.map((r) => (
                  <tr key={r.rfq_id}>
                    <td className="py-3 px-4 font-mono text-xs font-bold text-brand-700">
                      {r.rfq_code}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{r.title}</p>
                      <p className="text-xs text-slate-500">
                        {r.category} • {r.delivery_city}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">{r.company_id}</td>
                    <td className="py-3 px-4 text-xs">
                      {r.assigned_operator_id || <span className="text-amber-600">Unassigned</span>}
                    </td>
                    <td className="py-3 px-4"><StatusBadge status={r.status} /></td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setAssignRfq(r);
                          setOperatorInput(r.assigned_operator_id || "");
                        }}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        Assign
                      </button>
                      <Link to={`/app/rfqs/${r.rfq_id}`} className="btn-primary py-1 px-2.5 text-xs">
                        Assist <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SUPPLIER MASTER */}
      {tab === "suppliers" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                className="input-field pl-9 py-2 text-xs"
                placeholder="Search supplier, city, category..."
                value={supSearch}
                onChange={(e) => setSupSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setSupForm({
                  supplier_id: "",
                  company_name: "",
                  gstin: "",
                  contact_name: "",
                  email: "",
                  phone: "",
                  city: "",
                  state: "",
                  categories: PROCUREMENT_CATEGORIES[0],
                  certifications: "",
                  is_verified: true,
                  is_sponsored: false,
                  reliability_score: 80
                });
                setSupModalOpen(true);
              }}
              className="btn-primary text-xs"
            >
              <Plus className="w-4 h-4" /> Add Platform Supplier
            </button>
          </div>
          <div className="card-surface overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">City / State</th>
                  <th className="py-3 px-4">Categories</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4 text-right">Reliability</th>
                  <th className="py-3 px-4 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSuppliers.map((s) => (
                  <tr key={s.supplier_id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{s.company_name}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">{s.city}, {s.state}</td>
                    <td className="py-3 px-4 text-xs">{s.categories}</td>
                    <td className="py-3 px-4 space-x-1">
                      {String(s.is_verified).toLowerCase() === "true" ? (
                        <Badge variant="success">Verified</Badge>
                      ) : (
                        <Badge variant="warning">Pending</Badge>
                      )}
                      {String(s.is_sponsored).toLowerCase() === "true" && (
                        <Badge variant="brand">Sponsored</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs">{s.reliability_score}/100</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSupForm({
                            supplier_id: s.supplier_id,
                            company_name: s.company_name,
                            gstin: s.gstin,
                            contact_name: s.contact_name,
                            email: s.email,
                            phone: s.phone,
                            city: s.city,
                            state: s.state,
                            categories: s.categories,
                            certifications: s.certifications,
                            is_verified: String(s.is_verified).toLowerCase() === "true",
                            is_sponsored: String(s.is_sponsored).toLowerCase() === "true",
                            reliability_score: Number(s.reliability_score || 75)
                          });
                          setSupModalOpen(true);
                        }}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        Edit / Verify
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CUSTOMERS & PILOT LEADS */}
      {tab === "customers_leads" && (
        <div className="space-y-6">
          <div className="card-surface overflow-x-auto">
            <div className="p-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Registered Customer Companies</h2>
            </div>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-4">Company</th>
                  <th className="py-2.5 px-4">Industry</th>
                  <th className="py-2.5 px-4">Plan</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Referral</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <tr key={c.company_id}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{c.company_name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{c.industry}</td>
                    <td className="py-3 px-4 font-mono text-xs">{c.plan_id}</td>
                    <td className="py-3 px-4"><StatusBadge status={c.subscription_status} /></td>
                    <td className="py-3 px-4 font-mono text-xs">{c.referral_code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card-surface overflow-x-auto">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">Pilot Leads & Validation Funnel</h2>
              <div className="flex gap-2">
                <input
                  type="search"
                  className="input-field py-1.5 text-xs w-48"
                  placeholder="Search lead or notes..."
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                />
                <select
                  className="input-field py-1.5 text-xs w-36"
                  value={leadStageFilter}
                  onChange={(e) => setLeadStageFilter(e.target.value)}
                >
                  <option value="">All Stages</option>
                  <option value="NEW">NEW</option>
                  <option value="INTERVIEWED">INTERVIEWED</option>
                  <option value="PILOT_RFQ">PILOT RFQ</option>
                  <option value="CONVERTED">CONVERTED</option>
                  <option value="LOST">LOST</option>
                </select>
              </div>
            </div>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-4">Company & Contact</th>
                  <th className="py-2.5 px-4">Spend Band</th>
                  <th className="py-2.5 px-4">Interview / Pilot Notes</th>
                  <th className="py-2.5 px-4">Stage</th>
                  <th className="py-2.5 px-4 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.map((l) => (
                  <tr key={l.lead_id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{l.company_name}</p>
                      <p className="text-xs text-slate-500">
                        {l.contact_name} ({l.email})
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">{l.monthly_spend_band}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                      {l.notes || "—"}
                    </td>
                    <td className="py-3 px-4"><StatusBadge status={l.stage} /></td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditLead(l);
                          setLeadStageInput(l.stage);
                          setLeadNotesInput(l.notes || "");
                        }}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        Edit Stage / Notes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: INVOICES, EXPENSES & CAMPAIGNS */}
      {tab === "finance_campaigns" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card-surface p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-900">Record Operating Expense</h2>
              <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="date"
                  className="input-field text-xs"
                  required
                  value={expForm.date}
                  onChange={(e) => setExpForm({ ...expForm, date: e.target.value })}
                />
                <input
                  className="input-field text-xs"
                  required
                  placeholder="Category (e.g. Ops / Marketing)"
                  value={expForm.category}
                  onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
                />
                <input
                  className="input-field text-xs sm:col-span-2"
                  required
                  placeholder="Expense description"
                  value={expForm.description}
                  onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                />
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  className="input-field text-xs font-mono"
                  placeholder="Amount (INR)"
                  value={expForm.amount_inr}
                  onChange={(e) => setExpForm({ ...expForm, amount_inr: e.target.value })}
                />
                <button type="submit" className="btn-primary text-xs">
                  Add Expense
                </button>
              </form>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pt-2">
                {expenses.map((ex) => (
                  <div key={ex.expense_id} className="flex justify-between text-xs py-1.5 border-b border-slate-100">
                    <span>
                      <strong>{ex.date}</strong> — {ex.category}: {ex.description}
                    </span>
                    <span className="font-mono font-bold">{formatINR(ex.amount_inr)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-surface p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-brand-600" /> Growth & Outreach Campaigns
              </h2>
              <form onSubmit={handleAddCampaign} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="input-field text-xs"
                  required
                  placeholder="Campaign Name"
                  value={cmpForm.name}
                  onChange={(e) => setCmpForm({ ...cmpForm, name: e.target.value })}
                />
                <input
                  className="input-field text-xs"
                  placeholder="Channel (Email/WhatsApp/LinkedIn)"
                  value={cmpForm.channel}
                  onChange={(e) => setCmpForm({ ...cmpForm, channel: e.target.value })}
                />
                <input
                  type="number"
                  min={0}
                  className="input-field text-xs font-mono"
                  placeholder="Sent count"
                  value={cmpForm.sent_count}
                  onChange={(e) => setCmpForm({ ...cmpForm, sent_count: Number(e.target.value) })}
                />
                <button type="submit" className="btn-secondary text-xs">
                  Save Campaign
                </button>
              </form>
              <div className="space-y-2 max-h-48 overflow-y-auto pt-2">
                {campaigns.map((c) => (
                  <div key={c.campaign_id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-slate-500">
                        {c.channel} • UTM: <span className="font-mono">{c.utm_code}</span>
                      </p>
                    </div>
                    <div className="text-right font-mono">
                      <p>{c.sent_count} sent</p>
                      <p className="text-emerald-700">{c.conversions_count} conv.</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card-surface overflow-x-auto">
            <div className="p-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Recent Platform Invoices</h2>
            </div>
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-4">Invoice #</th>
                  <th className="py-2.5 px-4">Company</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4 text-right">Total INR</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.invoice_id}>
                    <td className="py-2.5 px-4 font-mono text-xs font-bold">{inv.invoice_number}</td>
                    <td className="py-2.5 px-4 font-mono text-xs">{inv.company_id}</td>
                    <td className="py-2.5 px-4 text-xs">{inv.type}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold">
                      {formatINR(inv.total_inr)}
                    </td>
                    <td className="py-2.5 px-4"><StatusBadge status={inv.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assign Operator Modal */}
      <Modal
        open={Boolean(assignRfq)}
        onClose={() => setAssignRfq(null)}
        title={`Assign Operator — ${assignRfq?.rfq_code || ""}`}
      >
        <form onSubmit={handleAssignOperator} className="space-y-4">
          <div>
            <label className="label-text">Operator Name or Admin User ID</label>
            <input
              className="input-field"
              required
              placeholder="e.g., Ops_Lead_Pune or USR_..."
              value={operatorInput}
              onChange={(e) => setOperatorInput(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setAssignRfq(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Assignment
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Pilot Lead Modal */}
      <Modal
        open={Boolean(editLead)}
        onClose={() => setEditLead(null)}
        title={`Update Pilot Lead — ${editLead?.company_name || ""}`}
      >
        <form onSubmit={handleSaveLeadEdit} className="space-y-4">
          <div>
            <label className="label-text">Pipeline Stage</label>
            <select
              className="input-field"
              value={leadStageInput}
              onChange={(e) => setLeadStageInput(e.target.value)}
            >
              <option value="NEW">NEW</option>
              <option value="INTERVIEWED">INTERVIEWED</option>
              <option value="PILOT_RFQ">PILOT RFQ</option>
              <option value="CONVERTED">CONVERTED</option>
              <option value="LOST">LOST</option>
            </select>
          </div>
          <div>
            <label className="label-text">Interview Notes / Purchasing Frequency / AOV</label>
            <textarea
              className="input-field min-h-[100px]"
              placeholder="Record purchasing frequency, supplier challenges, average order value..."
              value={leadNotesInput}
              onChange={(e) => setLeadNotesInput(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setEditLead(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Lead Update
            </button>
          </div>
        </form>
      </Modal>

      {/* Supplier Master Modal */}
      <Modal
        open={supModalOpen}
        onClose={() => setSupModalOpen(false)}
        title={supForm.supplier_id ? "Edit & Verify Supplier" : "Add Platform Supplier"}
      >
        <form onSubmit={handleSaveSupplier} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-text">Company Name *</label>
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
            <div>
              <label className="label-text">Categories</label>
              <input
                className="input-field"
                value={supForm.categories}
                onChange={(e) => setSupForm({ ...supForm, categories: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Reliability Score (0-100)</label>
              <input
                type="number"
                min={0}
                max={100}
                className="input-field font-mono"
                value={supForm.reliability_score}
                onChange={(e) =>
                  setSupForm({ ...supForm, reliability_score: Number(e.target.value) })
                }
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={supForm.is_verified}
                onChange={(e) => setSupForm({ ...supForm, is_verified: e.target.checked })}
              />
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Verified Supplier
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={supForm.is_sponsored}
                onChange={(e) => setSupForm({ ...supForm, is_sponsored: e.target.checked })}
              />
              Sponsored Disclosure Flag
            </label>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setSupModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Supplier
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
