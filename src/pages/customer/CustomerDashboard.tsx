import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  IndianRupee,
  MessageSquare,
  PlusCircle,
  Search,
  ShoppingBag,
  TrendingDown
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import { CustomerDashboardSummary, Rfq } from "../../types";
import { buildWhatsAppUrl, formatINR } from "../../config/constants";
import {
  EmptyState,
  ErrorAlert,
  KpiCard,
  PageLoader,
  StatusBadge
} from "../../components/ui/CommonUI";

export const CustomerDashboard: React.FC = () => {
  const { company, publicConfig } = useAuth();
  const [summary, setSummary] = useState<CustomerDashboardSummary | null>(null);
  const [allRfqs, setAllRfqs] = useState<Rfq[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sumRes, rfqList] = await Promise.all([api.getCustomerDashboard(), api.listRfqs()]);
      setSummary(sumRes);
      setAllRfqs(rfqList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <PageLoader label="Loading your procurement command centre..." />;
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <ErrorAlert message={error} onRetry={loadData} />
      </div>
    );
  }

  const kpis = summary?.kpis;
  const usagePct = kpis
    ? Math.min(100, Math.round((kpis.rfqs_used_cycle / Math.max(1, kpis.rfq_limit_monthly)) * 100))
    : 0;

  const filteredRfqs = allRfqs.filter((r) => {
    if (statusFilter && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        r.rfq_code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.delivery_city.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const whatsappIntakeLink = buildWhatsAppUrl(
    publicConfig.settings.whatsapp_number,
    `[PIaaS RFQ Intake]\nCompany: ${company?.company_name || ""}\nItem & Specs: \nQuantity: \nDelivery City: \nTarget Date: `
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-slate-900">
              {company?.company_name || "Buyer Workspace"}
            </h1>
            {company?.subscription_status && <StatusBadge status={company.subscription_status} />}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {company?.industry} • {company?.city}, {company?.state} • Referral:{" "}
            <span className="font-mono font-semibold text-slate-700">{company?.referral_code}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={whatsappIntakeLink}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50"
          >
            <MessageSquare className="w-4 h-4" /> WhatsApp Quick Intake
          </a>
          <Link to="/app/rfqs/new" className="btn-primary text-sm">
            <PlusCircle className="w-4 h-4" /> New Purchase Requirement
          </Link>
        </div>
      </div>

      {/* Unpaid Invoice Notice */}
      {kpis && kpis.unpaid_invoices_count > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-amber-900 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              You have <strong>{kpis.unpaid_invoices_count}</strong> unpaid invoice(s) awaiting
              payment proof submission.
            </span>
          </div>
          <Link to="/app/billing" className="btn-secondary text-xs py-1.5 px-3 shrink-0">
            Review Billing
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Active RFQs"
          value={kpis?.active_rfqs ?? 0}
          subtitle={`${kpis?.total_rfqs ?? 0} total requirements`}
          icon={<ClipboardList className="w-5 h-5" />}
          accent="brand"
        />
        <KpiCard
          label="Pending Buyer Decisions"
          value={kpis?.pending_decisions ?? 0}
          subtitle="Quotes awaiting evaluation / PO"
          icon={<ShoppingBag className="w-5 h-5" />}
          accent="amber"
        />
        <KpiCard
          label="Approved PO Spend"
          value={formatINR(kpis?.total_po_spend_inr ?? 0)}
          subtitle={`${kpis?.total_pos ?? 0} issued Purchase Orders`}
          icon={<IndianRupee className="w-5 h-5" />}
          accent="slate"
        />
        <KpiCard
          label="Verified Savings YTD"
          value={formatINR(kpis?.verified_savings_inr ?? 0)}
          subtitle="Baseline vs. approved landed cost"
          icon={<TrendingDown className="w-5 h-5" />}
          accent="emerald"
        />
      </div>

      {/* Monthly RFQ Quota Progress */}
      {kpis && (
        <div className="card-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Current Cycle RFQ Usage</span>
              <span className="font-mono">
                {kpis.rfqs_used_cycle} / {kpis.rfq_limit_monthly} RFQs
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePct >= 90 ? "bg-rose-500" : "bg-brand-600"
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
          </div>
          <Link to="/app/billing" className="text-xs font-semibold text-brand-600 hover:underline shrink-0">
            Manage Plan →
          </Link>
        </div>
      )}

      {/* Dynamic Filterable RFQs List */}
      <div className="card-surface overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Procurement Requests & RFQs</h2>
            <p className="text-xs text-slate-500">
              Click any RFQ to manage suppliers, extract quotes, compare landed costs, and approve POs.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                className="input-field pl-9 py-2 text-xs w-full sm:w-56"
                placeholder="Search code, title, city..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="input-field py-2 text-xs w-full sm:w-44"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="OPEN">Open / Dispatched</option>
              <option value="EVALUATING">Evaluating Quotes</option>
              <option value="PO_ISSUED">PO Issued</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        {filteredRfqs.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<ClipboardList className="w-6 h-6" />}
              title="No matching RFQs found"
              description="Submit a new purchase requirement using our category-adaptive intake and AI Requirement Intelligence."
              action={
                <Link to="/app/rfqs/new" className="btn-primary text-xs">
                  Submit First Requirement
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">RFQ Code</th>
                  <th className="py-3 px-4">Requirement</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Delivery City</th>
                  <th className="py-3 px-4 text-right">Budget</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRfqs.map((r) => (
                  <tr key={r.rfq_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-brand-700 whitespace-nowrap">
                      {r.rfq_code}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{r.title}</p>
                      <p className="text-xs text-slate-500">
                        Deadline: {String(r.deadline_at).slice(0, 10) || "TBD"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{r.category}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{r.delivery_city}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                      {r.budget_inr ? formatINR(r.budget_inr) : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/app/rfqs/${r.rfq_id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800"
                      >
                        Open Workspace <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
