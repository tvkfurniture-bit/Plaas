import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertOctagon,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  TrendingUp,
  Users
} from "lucide-react";
import { AdminDashboardAnalytics, Invoice } from "../../types";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { formatINR } from "../../config/constants";
import {
  ConfirmDialog,
  ErrorAlert,
  KpiCard,
  PageLoader,
  StatusBadge,
  useToast
} from "../../components/ui/CommonUI";

export const AdminDashboard: React.FC = () => {
  const { user, isSuperAdmin } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<AdminDashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verifyTarget, setVerifyTarget] = useState<{ inv: Invoice; approve: boolean } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api.getAdminDashboard());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleConfirmVerify = async () => {
    if (!verifyTarget) return;
    setVerifying(true);
    try {
      await api.verifyInvoicePayment({
        invoice_id: verifyTarget.inv.invoice_id,
        approve: verifyTarget.approve,
        reason: verifyTarget.approve ? "" : "Payment reference could not be matched"
      });
      showToast(
        verifyTarget.approve ? "Payment verified & subscription activated." : "Payment rejected.",
        "success"
      );
      setVerifyTarget(null);
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Verification failed", "error");
    } finally {
      setVerifying(false);
    }
  };

  if (loading) return <PageLoader label="Loading Admin Command Centre..." />;
  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <ErrorAlert message={error || "Dashboard unavailable"} onRetry={loadDashboard} />
      </div>
    );
  }

  const { kpis, pending_invoices, recent_rfqs } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Admin Command Centre</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Signed in as <strong>{user?.full_name}</strong> ({user?.role}) • Live Google Sheets
            telemetry
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/operations" className="btn-secondary text-xs">
            Operations, Suppliers & Billing
          </Link>
          <Link to="/admin/automation" className="btn-primary text-xs">
            Automation, Logs & Settings
          </Link>
        </div>
      </div>

      {kpis.unresolved_errors > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center justify-between gap-3 text-rose-900 text-sm">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0" />
            <span>
              <strong>{kpis.unresolved_errors}</strong> unresolved backend error(s) logged.
            </span>
          </div>
          <Link to="/admin/automation" className="btn-secondary text-xs py-1 px-3">
            Inspect Error Logs
          </Link>
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Customers (Active / Total)"
          value={`${kpis.paying_customers} / ${kpis.total_customers}`}
          subtitle={`${kpis.total_leads} tracked pilot leads`}
          icon={<Users className="w-5 h-5" />}
          accent="brand"
        />
        <KpiCard
          label="Suppliers (Verified / Total)"
          value={`${kpis.verified_suppliers} / ${kpis.total_suppliers}`}
          subtitle={`Response rate: ${kpis.supplier_response_rate_pct}%`}
          icon={<Building2 className="w-5 h-5" />}
          accent="slate"
        />
        <KpiCard
          label="Procurement Throughput"
          value={`${kpis.total_rfqs} RFQs / ${kpis.total_pos} POs`}
          subtitle={`${kpis.total_quotes} supplier quotes analysed`}
          icon={<ClipboardList className="w-5 h-5" />}
          accent="amber"
        />
        <KpiCard
          label="Verified Savings Delivered"
          value={formatINR(kpis.verified_savings_delivered_inr)}
          subtitle="Audited buyer savings YTD"
          icon={<TrendingUp className="w-5 h-5" />}
          accent="emerald"
        />
      </div>

      {/* Deterministic Revenue vs Expenses Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Paid Revenue (INR)"
          value={formatINR(kpis.paid_revenue_inr)}
          subtitle={`${kpis.pending_payment_verifications} payment proofs pending`}
          icon={<IndianRupee className="w-5 h-5" />}
          accent="emerald"
        />
        <KpiCard
          label="Operating Expenses (INR)"
          value={formatINR(kpis.total_expenses_inr)}
          subtitle="Recorded in Expenses ledger"
          icon={<IndianRupee className="w-5 h-5" />}
          accent="slate"
        />
        <KpiCard
          label="Net Operating Margin"
          value={formatINR(kpis.net_margin_inr)}
          subtitle="Paid Revenue minus Expenses"
          icon={<IndianRupee className="w-5 h-5" />}
          accent={kpis.net_margin_inr >= 0 ? "emerald" : "amber"}
        />
      </div>

      {/* Pending Payment Verifications */}
      <div className="card-surface overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pending Payment Verifications ({pending_invoices.length})
            </h2>
            <p className="text-xs text-slate-500">
              Requires Super Admin verification before activating paid subscriptions or reports.
            </p>
          </div>
        </div>
        {pending_invoices.length === 0 ? (
          <div className="p-6 text-xs text-slate-500 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> All submitted payment proofs have
            been processed.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Company ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">UTR / Ref</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pending_invoices.map((inv) => (
                  <tr key={inv.invoice_id}>
                    <td className="py-3 px-4 font-mono text-xs font-bold">{inv.invoice_number}</td>
                    <td className="py-3 px-4 font-mono text-xs">{inv.company_id}</td>
                    <td className="py-3 px-4 text-xs">{inv.type}</td>
                    <td className="py-3 px-4 font-mono text-xs">
                      {inv.payment_ref}
                      {inv.proof_file_url && (
                        <>
                          {" • "}
                          <a
                            href={inv.proof_file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand-600 underline"
                          >
                            Proof ↗
                          </a>
                        </>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {formatINR(inv.total_inr)}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {isSuperAdmin ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setVerifyTarget({ inv, approve: true })}
                            className="btn-primary py-1 px-2.5 text-xs"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => setVerifyTarget({ inv, approve: false })}
                            className="btn-danger py-1 px-2.5 text-xs"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">Super Admin Only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Cross-Tenant RFQs */}
      <div className="card-surface overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Recent Platform RFQs (Assist Mode)</h2>
          <Link to="/admin/operations" className="text-xs font-semibold text-brand-600 hover:underline">
            Manage All Operations →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 px-4">RFQ Code</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Operator</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Workspace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent_rfqs.map((r) => (
                <tr key={r.rfq_id}>
                  <td className="py-3 px-4 font-mono text-xs font-bold text-brand-700">
                    {r.rfq_code}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">{r.title}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{r.category}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500">
                    {r.assigned_operator_id || "Unassigned"}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      to={`/app/rfqs/${r.rfq_id}`}
                      className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1 hover:underline"
                    >
                      Open <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        onConfirm={handleConfirmVerify}
        loading={verifying}
        danger={verifyTarget ? !verifyTarget.approve : false}
        title={verifyTarget && verifyTarget.approve ? "Confirm Payment Verification" : "Reject Payment Proof"}
        description={
          verifyTarget && verifyTarget.approve
            ? `Mark invoice ${verifyTarget.inv.invoice_number} (${formatINR(
                verifyTarget.inv.total_inr
              )}) as PAID and activate the associated subscription/report?`
            : `Reject payment proof for ${verifyTarget?.inv.invoice_number || ""} and return it to UNPAID status?`
        }
        confirmLabel={verifyTarget && verifyTarget.approve ? "Approve & Activate" : "Reject Payment"}
      />
    </div>
  );
};
