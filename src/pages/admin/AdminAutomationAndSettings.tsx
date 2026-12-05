import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  DatabaseBackup,
  HelpCircle,
  Play,
  Settings,
  Shield,
  UserPlus
} from "lucide-react";
import {
  AuditLog,
  AutomationStatus,
  ErrorLog,
  NotificationOrTicket
} from "../../types";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import {
  Badge,
  ErrorAlert,
  PageLoader,
  StatusBadge,
  useToast
} from "../../components/ui/CommonUI";

export const AdminAutomationAndSettings: React.FC = () => {
  const { isSuperAdmin, publicConfig, refreshPublicConfig } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [autoStatus, setAutoStatus] = useState<AutomationStatus | null>(null);
  const [audits, setAudits] = useState<AuditLog[]>([]);
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [tickets, setTickets] = useState<NotificationOrTicket[]>([]);
  const [runningJob, setRunningJob] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Super Admin settings form (synced via useEffect when backend config loads)
  const [settingsForm, setSettingsForm] = useState({
    company_legal_name: publicConfig.settings.company_legal_name,
    support_email: publicConfig.settings.support_email,
    whatsapp_number: publicConfig.settings.whatsapp_number,
    upi_id: publicConfig.settings.upi_id,
    bank_details_text: publicConfig.settings.bank_details_text,
    gst_rate_pct: String(publicConfig.settings.gst_rate_pct),
    supplier_report_fee_inr: String(publicConfig.settings.supplier_report_fee_inr),
    social_linkedin: publicConfig.settings.social_linkedin,
    social_x: publicConfig.settings.social_x,
    social_youtube: publicConfig.settings.social_youtube
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm({
      company_legal_name: publicConfig.settings.company_legal_name,
      support_email: publicConfig.settings.support_email,
      whatsapp_number: publicConfig.settings.whatsapp_number,
      upi_id: publicConfig.settings.upi_id,
      bank_details_text: publicConfig.settings.bank_details_text,
      gst_rate_pct: String(publicConfig.settings.gst_rate_pct),
      supplier_report_fee_inr: String(publicConfig.settings.supplier_report_fee_inr),
      social_linkedin: publicConfig.settings.social_linkedin,
      social_x: publicConfig.settings.social_x,
      social_youtube: publicConfig.settings.social_youtube
    });
  }, [publicConfig.settings]);

  // Create Admin account form
  const [adminForm, setAdminForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "OPS_ADMIN"
  });
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statusRes, logsRes, notifRes] = await Promise.all([
        api.getAutomationStatus(),
        api.listLogs(),
        api.listNotificationsAndSupport()
      ]);
      setAutoStatus(statusRes);
      setAudits(logsRes.audit_logs);
      setErrors(logsRes.error_logs);
      setTickets(notifRes.filter((n) => n.record_type === "TICKET"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load automation centre");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRunJob = async (jobName: string) => {
    setRunningJob(jobName);
    try {
      const res = await api.runAutomationJob(jobName);
      showToast(`${jobName} executed: ${JSON.stringify(res)}`, "success");
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Automation job failed", "error");
    } finally {
      setRunningJob("");
    }
  };

  const handleResolveError = async (errId: string) => {
    try {
      await api.resolveErrorLog(errId);
      showToast("Error marked resolved.", "success");
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to resolve error", "error");
    }
  };

  const handleReplyTicket = async (recordId: string, status: string) => {
    try {
      await api.updateSupportOrNotification({
        record_id: recordId,
        status,
        admin_reply: replyDrafts[recordId] || ""
      });
      showToast("Ticket updated.", "success");
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.updateSystemSettings({ settings: settingsForm });
      await refreshPublicConfig();
      showToast("System settings updated globally.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Settings save failed", "error");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      await api.createAdminAccount(adminForm);
      setAdminForm({ full_name: "", email: "", password: "", role: "OPS_ADMIN" });
      showToast("Administrator account provisioned.", "success");
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Creation failed", "error");
    } finally {
      setCreatingAdmin(false);
    }
  };

  if (loading) return <PageLoader label="Loading Automation Centre & Logs..." />;
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <ErrorAlert message={error} onRetry={loadAll} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Automation Centre, Logs & System Governance
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Monitor Google Apps Script triggers, free-tier Gmail/Gemini quotas, Drive backups, and
          immutable security audit records.
        </p>
      </div>

      {/* Automation Status & Manual Triggers */}
      {autoStatus && (
        <div className="card-surface p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-600" /> Scheduled Workflows & Quota Monitor
            </h2>
            <div className="flex flex-wrap gap-2">
              <Badge variant={autoStatus.gemini_configured ? "success" : "warning"}>
                Gemini AI: {autoStatus.gemini_configured ? "Configured" : "Fallback Mode"}
              </Badge>
              <Badge variant="brand">
                Gmail Today: {autoStatus.gmail_sent_today} / {autoStatus.gmail_safe_daily_limit}
              </Badge>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {[
              ["GMAIL_INTAKE", "Poll Gmail RFQ Intake"],
              ["FOLLOWUP_SWEEP", "Run T+48h RFQ Follow-Ups"],
              ["SLA_AND_RENEWALS", "Check Delivery SLAs & Renewals"],
              ["DATABASE_BACKUP", "Create Drive Sheet Backup"],
              ["INSTALL_TRIGGERS", "Verify / Install 4 Scheduled Triggers"]
            ].map(([job, label]) => (
              <button
                key={job}
                type="button"
                disabled={runningJob === job}
                onClick={() => handleRunJob(job)}
                className="btn-secondary text-xs"
              >
                {job === "DATABASE_BACKUP" ? (
                  <DatabaseBackup className="w-4 h-4 text-brand-600" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-brand-600" />
                )}
                {runningJob === job ? "Running..." : label}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500">
            Active Project Triggers ({autoStatus.triggers.length}):{" "}
            {autoStatus.triggers.map((t) => t.handler).join(", ") || "None installed yet"}
          </div>
        </div>
      )}

      {/* Support Queue */}
      <div className="card-surface p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-brand-600" /> Customer Support Queue ({tickets.length})
        </h2>
        {tickets.length === 0 ? (
          <p className="text-xs text-slate-500">No support tickets submitted.</p>
        ) : (
          <div className="space-y-3">
            {tickets.map((t) => (
              <div key={t.record_id} className="p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-sm">{t.title}</span>
                  <StatusBadge status={t.status} />
                </div>
                <p className="text-slate-600">{t.message}</p>
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    className="input-field py-1.5 text-xs flex-1"
                    placeholder={t.admin_reply || "Type official support reply..."}
                    value={replyDrafts[t.record_id] ?? t.admin_reply}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [t.record_id]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => handleReplyTicket(t.record_id, "RESOLVED")}
                    className="btn-primary py-1.5 px-3 text-xs shrink-0"
                  >
                    Reply & Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Super Admin Settings & Team */}
      {isSuperAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveSettings} className="lg:col-span-8 card-surface p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
              <Settings className="w-5 h-5 text-brand-600" /> Super Admin System Settings
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label-text">Legal Entity Name</label>
                <input
                  className="input-field text-xs"
                  value={settingsForm.company_legal_name}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, company_legal_name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label-text">Support Email</label>
                <input
                  type="email"
                  className="input-field text-xs"
                  value={settingsForm.support_email}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, support_email: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label-text">WhatsApp Number (Country Code + Digits)</label>
                <input
                  className="input-field text-xs font-mono"
                  placeholder="9198XXXXXXXX"
                  value={settingsForm.whatsapp_number}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, whatsapp_number: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label-text">UPI ID for Invoice Payments</label>
                <input
                  className="input-field text-xs font-mono"
                  placeholder="business@okicici"
                  value={settingsForm.upi_id}
                  onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">GST Rate %</label>
                <input
                  type="number"
                  className="input-field text-xs font-mono"
                  value={settingsForm.gst_rate_pct}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, gst_rate_pct: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label-text">Market Report Fee (INR)</label>
                <input
                  type="number"
                  className="input-field text-xs font-mono"
                  value={settingsForm.supplier_report_fee_inr}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, supplier_report_fee_inr: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Bank Transfer Instructions</label>
                <input
                  className="input-field text-xs"
                  value={settingsForm.bank_details_text}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, bank_details_text: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label-text">LinkedIn URL</label>
                <input
                  className="input-field text-xs"
                  value={settingsForm.social_linkedin}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, social_linkedin: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label-text">YouTube URL</label>
                <input
                  className="input-field text-xs"
                  value={settingsForm.social_youtube}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, social_youtube: e.target.value })
                  }
                />
              </div>
            </div>
            <button type="submit" className="btn-primary text-xs" disabled={savingSettings}>
              {savingSettings ? "Saving..." : "Save Global Settings"}
            </button>
          </form>

          <form onSubmit={handleCreateAdmin} className="lg:col-span-4 card-surface p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-brand-600" /> Provision Admin
            </h2>
            <div>
              <label className="label-text">Full Name</label>
              <input
                className="input-field text-xs"
                required
                value={adminForm.full_name}
                onChange={(e) => setAdminForm({ ...adminForm, full_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Email</label>
              <input
                type="email"
                className="input-field text-xs"
                required
                value={adminForm.email}
                onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Password (Min 10 chars)</label>
              <input
                type="password"
                minLength={10}
                className="input-field text-xs"
                required
                value={adminForm.password}
                onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Role</label>
              <select
                className="input-field text-xs"
                value={adminForm.role}
                onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value })}
              >
                <option value="OPS_ADMIN">OPS_ADMIN</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              </select>
            </div>
            <button type="submit" className="btn-secondary text-xs w-full" disabled={creatingAdmin}>
              {creatingAdmin ? "Creating..." : "Create Admin User"}
            </button>
          </form>
        </div>
      )}

      {/* Error & Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" /> Error Logs ({errors.length})
          </h2>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {errors.length === 0 ? (
              <p className="text-xs text-slate-500">No backend errors logged.</p>
            ) : (
              errors.map((err) => (
                <div key={err.error_id} className="p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="font-mono font-bold text-rose-700">
                      {err.module}.{err.function_name}
                    </span>
                    <span className="text-slate-400">{String(err.timestamp).slice(0, 19)}</span>
                  </div>
                  <p className="text-slate-700">{err.error_message}</p>
                  {String(err.resolved).toLowerCase() !== "true" && (
                    <button
                      type="button"
                      onClick={() => handleResolveError(err.error_id)}
                      className="text-brand-600 font-semibold hover:underline"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
            <Shield className="w-4 h-4 text-brand-600" /> Security & Operations Audit Trail
          </h2>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {audits.map((log) => (
              <div key={log.log_id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <div className="flex justify-between font-mono">
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <span className="text-slate-400">{String(log.timestamp).slice(0, 19)}</span>
                </div>
                <p className="text-slate-600 mt-0.5">
                  Actor: {log.actor_role} ({log.actor_user_id}) • Entity: {log.entity_type}{" "}
                  {log.entity_id}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
