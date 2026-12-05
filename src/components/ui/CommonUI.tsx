import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  Share2,
  X
} from "lucide-react";
import { buildWhatsAppUrl } from "../../config/constants";

/* ---------- Toast System ---------- */

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismiss = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 shadow-elevated text-sm bg-white ${
              t.type === "success"
                ? "border-emerald-200 text-emerald-900"
                : t.type === "error"
                ? "border-rose-200 text-rose-900"
                : "border-brand-200 text-slate-900"
            }`}
          >
            {t.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : t.type === "error" ? (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
            )}
            <p className="flex-1 leading-snug font-medium">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="text-slate-400 hover:text-slate-600 p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

/* ---------- Badges ---------- */

type BadgeVariant = "neutral" | "brand" | "success" | "warning" | "danger";

export const Badge: React.FC<{ children: React.ReactNode; variant?: BadgeVariant; className?: string }> = ({
  children,
  variant = "neutral",
  className = ""
}) => {
  const styles: Record<BadgeVariant, string> = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    brand: "bg-brand-50 text-brand-800 border-brand-200",
    success: "bg-emerald-50 text-emerald-800 border-emerald-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    danger: "bg-rose-50 text-rose-800 border-rose-200"
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const norm = String(status || "").toUpperCase();
  let variant: BadgeVariant = "neutral";
  if (
    ["ACTIVE", "PAID", "APPROVED_ISSUED", "DELIVERED", "CLOSED", "COMPLIANT", "AWARDED", "VERIFIED", "READY", "CONVERTED", "RESOLVED", "RESPONDED"].includes(
      norm
    )
  ) {
    variant = "success";
  } else if (["OPEN", "EVALUATING", "SENT", "IN_TRANSIT", "SHORTLISTED", "SUBMITTED", "PILOT_RFQ", "IN_PROGRESS"].includes(norm)) {
    variant = "brand";
  } else if (["TRIAL", "VERIFICATION_PENDING", "PARTIAL_DEVIATION", "DEVIATION", "AWAITING_PAYMENT", "QUOTES_RECEIVED", "ACKNOWLEDGED", "INTERVIEWED", "UNREAD"].includes(norm)) {
    variant = "warning";
  } else if (["UNPAID", "PAST_DUE", "CANCELLED", "NON_COMPLIANT", "REJECTED", "DISPUTED", "SUSPENDED", "LOST", "NO_RESPONSE"].includes(norm)) {
    variant = "danger";
  }
  return <Badge variant={variant}>{norm.replace(/_/g, " ")}</Badge>;
};

/* ---------- KPI Card ---------- */

export const KpiCard: React.FC<{
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  accent?: "brand" | "emerald" | "amber" | "slate";
}> = ({ label, value, subtitle, icon, accent = "brand" }) => {
  const iconBg = {
    brand: "bg-brand-50 text-brand-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    slate: "bg-slate-100 text-slate-700"
  }[accent];

  return (
    <div className="card-surface p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">{label}</p>
        <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums truncate">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>}
      </div>
      {icon && <div className={`p-2.5 rounded-xl shrink-0 ${iconBg}`}>{icon}</div>}
    </div>
  );
};

/* ---------- Modal & ConfirmDialog ---------- */

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, children, maxWidthClass = "max-w-xl" }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white rounded-2xl shadow-elevated border border-slate-200 max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  loading = false
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button
          type="button"
          className={danger ? "btn-danger" : "btn-primary"}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

/* ---------- Empty, Loading & Error States ---------- */

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="card-surface p-8 text-center flex flex-col items-center justify-center">
    {icon && <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-3">{icon}</div>}
    <h4 className="text-base font-bold text-slate-900">{title}</h4>
    <p className="mt-1 text-sm text-slate-500 max-w-md">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const PageLoader: React.FC<{ label?: string }> = ({ label = "Loading procurement data..." }) => (
  <div className="flex flex-col items-center justify-center py-16 text-slate-500 gap-3">
    <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const ErrorAlert: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-900">
    <div className="flex items-start gap-2.5">
      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
      <p className="text-sm font-medium">{message}</p>
    </div>
    {onRetry && (
      <button type="button" onClick={onRetry} className="btn-secondary text-xs py-1.5 px-3 shrink-0">
        Retry
      </button>
    )}
  </div>
);

/* ---------- Social & Referral Share Controls ---------- */

export const ShareButtons: React.FC<{ title: string; shareUrl?: string; whatsappNumber?: string }> = ({
  title,
  shareUrl,
  whatsappNumber = ""
}) => {
  const { showToast } = useToast();
  const targetUrl = shareUrl || (typeof window !== "undefined" ? window.location.href : "");
  const encodedUrl = encodeURIComponent(targetUrl);
  const encodedTitle = encodeURIComponent(title);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      showToast("Share link copied to clipboard.", "success");
    } catch {
      showToast("Could not copy link automatically.", "error");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
        <Share2 className="w-3.5 h-3.5" /> Share:
      </span>
      <a
        href={buildWhatsAppUrl(whatsappNumber, `${title} — ${targetUrl}`)}
        target="_blank"
        rel="noopener noreferrer"
        className="px-2.5 py-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
      >
        WhatsApp
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="px-2.5 py-1 rounded-md border border-sky-200 bg-sky-50 text-sky-800 text-xs font-semibold hover:bg-sky-100"
      >
        LinkedIn
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200"
      >
        X
      </a>
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
      >
        <Copy className="w-3 h-3" /> Copy Link
      </button>
    </div>
  );
};
