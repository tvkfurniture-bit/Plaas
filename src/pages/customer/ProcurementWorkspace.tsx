import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FileText,
  Mail,
  Plus,
  Scale,
  Send,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Upload
} from "lucide-react";
import {
  AiRequirementAnalysis,
  NegotiationBrief,
  PurchaseOrder,
  Quotation,
  RfqWorkspace,
  Supplier
} from "../../types";
import {
  CATEGORY_DYNAMIC_SPECS,
  PROCUREMENT_CATEGORIES,
  formatINR
} from "../../config/constants";
import { api, fileToBase64, parseSpreadsheetToText } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  PageLoader,
  StatusBadge,
  useToast
} from "../../components/ui/CommonUI";

/* ==========================================================================
   1. NEW RFQ PAGE (Category-Adaptive Dynamic Intake + AI Requirement Agent)
   ========================================================================== */

interface DraftItemRow {
  item_name: string;
  specifications: string;
  quantity: number;
  uom: string;
  target_unit_price_inr: number;
  historical_benchmark_unit_price_inr?: number;
}

export const NewRfqPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { company } = useAuth();

  const [category, setCategory] = useState<string>(PROCUREMENT_CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [rawInput, setRawInput] = useState("");
  const [deliveryCity, setDeliveryCity] = useState(company?.city || "");
  const [requiredByDate, setRequiredByDate] = useState("");
  const [budgetInr, setBudgetInr] = useState<string>("");
  const [dynamicSpecs, setDynamicSpecs] = useState<Record<string, string>>({});
  const [items, setItems] = useState<DraftItemRow[]>([
    { item_name: "", specifications: "", quantity: 1, uom: "Nos", target_unit_price_inr: 0 }
  ]);
  const [aiAnalysis, setAiAnalysis] = useState<AiRequirementAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [attachment, setAttachment] = useState<{ base64: string; name: string; mimeType: string } | null>(
    null
  );

  const adaptiveFields = CATEGORY_DYNAMIC_SPECS[category] || [];

  const handleCategoryChange = (nextCat: string) => {
    setCategory(nextCat);
    setDynamicSpecs({});
  };

  const buildCombinedRawText = () => {
    const specLines = Object.entries(dynamicSpecs)
      .filter(([, v]) => v.trim())
      .map(([k, v]) => `${k}: ${v}`)
      .join("; ");
    return [rawInput.trim(), specLines ? `Category Parameters: ${specLines}` : ""]
      .filter(Boolean)
      .join("\n");
  };

  const handleRunAiAnalysis = async () => {
    const combined = buildCombinedRawText();
    if (!combined) {
      showToast("Describe what you need to purchase before running AI analysis.", "error");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.analyzeRequirement({
        raw_input: combined,
        category,
        delivery_city: deliveryCity
      });
      setAiAnalysis(res);
      if (res.suggested_title && !title.trim()) setTitle(res.suggested_title);
      if (res.items && res.items.length > 0) {
        setItems(
          res.items.map((it) => ({
            item_name: it.item_name || "",
            specifications: it.specifications || "",
            quantity: Number(it.quantity || 1),
            uom: it.uom || "Nos",
            target_unit_price_inr: Number(it.target_unit_price_inr || 0),
            historical_benchmark_unit_price_inr: Number(it.historical_benchmark_unit_price_inr || 0)
          }))
        );
      }
      showToast(
        res.ai_used
          ? "AI Requirement Intelligence structured your RFQ and checked benchmarks."
          : "Structured using deterministic fallback (Gemini key not configured or busy).",
        res.ai_used ? "success" : "info"
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Analysis failed", "error");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAttachmentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const encoded = await fileToBase64(file);
      setAttachment(encoded);
      showToast(`Attached "${file.name}" for Drive upload.`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "File attachment error", "error");
    }
  };

  const appendMissingSpecChip = (gapText: string) => {
    setRawInput((prev) => `${prev ? prev + "\n" : ""}Clarification (${gapText}): `);
  };

  const updateItem = (idx: number, patch: Partial<DraftItemRow>) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      { item_name: "", specifications: "", quantity: 1, uom: "Nos", target_unit_price_inr: 0 }
    ]);
  };

  const removeItemRow = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.item_name.trim());
    if (validItems.length === 0) {
      showToast("Add at least one line item with an item name.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createRfq({
        title: title.trim() || validItems[0].item_name,
        category,
        raw_input: buildCombinedRawText() || title,
        delivery_city: deliveryCity,
        required_by_date: requiredByDate,
        budget_inr: Number(budgetInr || 0),
        ai_gaps: aiAnalysis?.missing_specifications || [],
        items: validItems,
        attachment_base64: attachment?.base64 || "",
        attachment_name: attachment?.name || "",
        attachment_mime: attachment?.mimeType || ""
      });
      showToast(`Created ${res.rfq.rfq_code}. Next: shortlist & dispatch to suppliers.`, "success");
      navigate(`/app/rfqs/${res.rfq.rfq_id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create RFQ", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/app/dashboard"
            className="text-xs font-semibold text-slate-500 hover:text-brand-600 inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Submit Purchase Requirement
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Select a category to load dynamic technical prompts, run AI Requirement Intelligence, and
            verify line items.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmitRfq} className="space-y-6">
        <div className="card-surface p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Procurement Category *</label>
              <select
                className="input-field"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                {PROCUREMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Requirement Title *</label>
              <input
                className="input-field"
                required
                placeholder="e.g., 15 kW IE3 Induction Motors for Plant B"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="label-text">Delivery City / Site *</label>
              <input
                className="input-field"
                required
                placeholder="e.g., Pune, Maharashtra"
                value={deliveryCity}
                onChange={(e) => setDeliveryCity(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Required By</label>
                <input
                  type="date"
                  className="input-field"
                  value={requiredByDate}
                  onChange={(e) => setRequiredByDate(e.target.value)}
                />
              </div>
              <div>
                <label className="label-text">Est. Budget (INR)</label>
                <input
                  type="number"
                  min={0}
                  className="input-field font-mono"
                  placeholder="250000"
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
              Dynamic Technical Fields — {category}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {adaptiveFields.map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {f.label}
                  </label>
                  <input
                    className="input-field py-2 text-xs"
                    placeholder={f.placeholder}
                    value={dynamicSpecs[f.label] || ""}
                    onChange={(e) =>
                      setDynamicSpecs((prev) => ({ ...prev, [f.label]: e.target.value }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="label-text mb-0">Raw Requirement / Specifications Notes</label>
              <button
                type="button"
                onClick={handleRunAiAnalysis}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold hover:bg-brand-100 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {analyzing ? "Analysing Specs..." : "Run AI Requirement Intelligence"}
              </button>
            </div>
            <textarea
              className="input-field min-h-[110px]"
              placeholder="Paste BOQ text, email notes, part numbers, standards, or delivery instructions..."
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
            />
          </div>

          {aiAnalysis && (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <Bot className="w-4 h-4" /> AI Gap & Inconsistency Detection
              </div>
              {aiAnalysis.missing_specifications?.length > 0 && (
                <div>
                  <p className="text-xs text-amber-800 mb-1.5">
                    Click a missing specification chip below to clarify it in your requirement:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {aiAnalysis.missing_specifications.map((gap) => (
                      <button
                        key={gap}
                        type="button"
                        onClick={() => appendMissingSpecChip(gap)}
                        className="px-2.5 py-1 rounded-full bg-white border border-amber-300 text-amber-900 text-xs font-medium hover:bg-amber-100 text-left"
                      >
                        + {gap}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {aiAnalysis.inconsistencies?.length > 0 && (
                <p className="text-xs text-rose-700 font-semibold">
                  Inconsistencies flagged: {aiAnalysis.inconsistencies.join(" | ")}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="label-text">Optional Specification Sheet / Drawing (Max 4 MB)</label>
            <input
              type="file"
              onChange={handleAttachmentChange}
              className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white hover:file:bg-slate-50"
            />
            {attachment && (
              <p className="text-xs text-emerald-700 mt-1 font-medium">
                Ready for Google Drive upload: {attachment.name}
              </p>
            )}
          </div>
        </div>

        <div className="card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Standardised RFQ Line Items</h2>
            <button type="button" onClick={addItemRow} className="btn-secondary py-1.5 px-3 text-xs">
              <Plus className="w-3.5 h-3.5" /> Add Line Item
            </button>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
              >
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Item Name *
                  </label>
                  <input
                    className="input-field py-2 text-xs"
                    required
                    value={item.item_name}
                    onChange={(e) => updateItem(idx, { item_name: e.target.value })}
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Technical Specifications
                  </label>
                  <input
                    className="input-field py-2 text-xs"
                    value={item.specifications}
                    onChange={(e) => updateItem(idx, { specifications: e.target.value })}
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Qty *</label>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    className="input-field py-2 text-xs font-mono"
                    required
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">UoM</label>
                  <input
                    className="input-field py-2 text-xs"
                    value={item.uom}
                    onChange={(e) => updateItem(idx, { uom: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Target Rate (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    className="input-field py-2 text-xs font-mono"
                    value={item.target_unit_price_inr}
                    onChange={(e) =>
                      updateItem(idx, { target_unit_price_inr: Number(e.target.value) })
                    }
                  />
                  {item.historical_benchmark_unit_price_inr ? (
                    <p className="text-[10px] text-emerald-700 mt-0.5 font-mono">
                      Hist. avg: {formatINR(item.historical_benchmark_unit_price_inr)}
                    </p>
                  ) : null}
                </div>
                <div className="md:col-span-1 flex justify-end pt-5">
                  <button
                    type="button"
                    onClick={() => removeItemRow(idx)}
                    disabled={items.length <= 1}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 disabled:opacity-30"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Link to="/app/dashboard" className="btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Creating RFQ..." : "Create Standardised RFQ"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

/* ==========================================================================
   2. RFQ PROCUREMENT WORKSPACE (Dynamic Stepper, Multi-Format Quote Intake,
      Priority Weight Sliders Matrix, Deviation Drawer & PO Approval)
   ========================================================================== */

type WorkspaceTab = "specs" | "suppliers" | "quotes" | "compare" | "negotiate";

export const RfqWorkspacePage: React.FC = () => {
  const { rfqId } = useParams<{ rfqId: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [workspace, setWorkspace] = useState<RfqWorkspace | null>(null);
  const [allVisibleSuppliers, setAllVisibleSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("specs");

  // Supplier Discovery & Dispatch state
  const [matchedSuppliers, setMatchedSuppliers] = useState<Supplier[]>([]);
  const [selectedSupIds, setSelectedSupIds] = useState<string[]>([]);
  const [matchingBusy, setMatchingBusy] = useState(false);
  const [dispatchConfirmOpen, setDispatchConfirmOpen] = useState(false);
  const [dispatchBusy, setDispatchBusy] = useState(false);

  // Multi-format Quote Intake state
  const [quoteSupplierId, setQuoteSupplierId] = useState("");
  const [quoteRef, setQuoteRef] = useState("");
  const [rawQuoteText, setRawQuoteText] = useState("");
  const [quoteFile, setQuoteFile] = useState<{ base64: string; name: string; mimeType: string } | null>(
    null
  );
  const [extractingAi, setExtractingAi] = useState(false);
  const [quotePaymentTerms, setQuotePaymentTerms] = useState("30 Days Net");
  const [quoteDeliveryDays, setQuoteDeliveryDays] = useState(14);
  const [quoteWarrantyMonths, setQuoteWarrantyMonths] = useState(12);
  const [quotePackingFreight, setQuotePackingFreight] = useState(0);
  const [quoteItemsDraft, setQuoteItemsDraft] = useState<
    Array<{
      rfq_item_id: string;
      item_name: string;
      offered_spec: string;
      unit_price_inr: number;
      gst_pct: number;
      compliance_flag: "COMPLIANT" | "DEVIATION" | "NON_COMPLIANT";
      deviation_note: string;
    }>
  >([]);
  const [savingQuote, setSavingQuote] = useState(false);

  // Dynamic Comparison Priority Weight Sliders + Expandable Line-Item Inspector
  const [weights, setWeights] = useState({ price: 40, compliance: 30, speed: 15, reliability: 15 });
  const [expandedQuoteId, setExpandedQuoteId] = useState<string>("");

  // Negotiation & PO Approval state
  const [selectedQuoteForPo, setSelectedQuoteForPo] = useState<Quotation | null>(null);
  const [briefLoadingId, setBriefLoadingId] = useState("");
  const [negotiatedFinalInr, setNegotiatedFinalInr] = useState<number>(0);
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [poConfirmOpen, setPoConfirmOpen] = useState(false);
  const [issuingPo, setIssuingPo] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!rfqId) return;
    setLoading(true);
    setError("");
    try {
      const [ws, supList] = await Promise.all([
        api.getRfqWorkspace(rfqId),
        api.listSuppliers()
      ]);
      setWorkspace(ws);
      setAllVisibleSuppliers(supList);
      setQuoteItemsDraft(
        ws.items.map((it) => ({
          rfq_item_id: it.item_id,
          item_name: it.item_name,
          offered_spec: it.specifications,
          unit_price_inr: 0,
          gst_pct: 18,
          compliance_flag: "COMPLIANT",
          deviation_note: ""
        }))
      );
      if (ws.shortlisted_suppliers.length > 0) {
        setQuoteSupplierId((prev) => prev || ws.shortlisted_suppliers[0].supplier_id);
      } else if (supList.length > 0) {
        setQuoteSupplierId((prev) => prev || supList[0].supplier_id);
      }
      if (ws.quotations.length > 0) {
        const best = [...ws.quotations].sort((a, b) => Number(b.value_score) - Number(a.value_score))[0];
        setSelectedQuoteForPo(best);
        setNegotiatedFinalInr(Number(best.total_landed_cost_inr));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load RFQ workspace");
    } finally {
      setLoading(false);
    }
  }, [rfqId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleMatchSuppliers = async () => {
    if (!rfqId) return;
    setMatchingBusy(true);
    try {
      const list = await api.matchSuppliers(rfqId);
      setMatchedSuppliers(list);
      if (list.length === 0) {
        showToast("No matching suppliers found yet. Add suppliers in Vendors or Admin.", "info");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Matching failed", "error");
    } finally {
      setMatchingBusy(false);
    }
  };

  const handleShortlist = async () => {
    if (!rfqId || selectedSupIds.length === 0) return;
    try {
      await api.shortlistSuppliers({ rfq_id: rfqId, supplier_ids: selectedSupIds });
      setSelectedSupIds([]);
      showToast("Suppliers added to shortlist.", "success");
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Shortlisting failed", "error");
    }
  };

  const handleConfirmDispatch = async () => {
    if (!rfqId) return;
    setDispatchBusy(true);
    try {
      const res = await api.dispatchRfq({ rfq_id: rfqId, confirmed: true });
      showToast(`Dispatched RFQ emails to ${res.sent_count} supplier(s).`, "success");
      setDispatchConfirmOpen(false);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Dispatch failed", "error");
    } finally {
      setDispatchBusy(false);
    }
  };

  const handleQuoteFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.toLowerCase();
    try {
      if (ext.endsWith(".xlsx") || ext.endsWith(".xls") || ext.endsWith(".csv")) {
        const csvText = await parseSpreadsheetToText(file);
        setRawQuoteText(csvText);
        const encoded = await fileToBase64(file);
        setQuoteFile(encoded);
        showToast(`Parsed "${file.name}" spreadsheet locally. Click Extract With AI or verify rows.`, "success");
      } else {
        const encoded = await fileToBase64(file);
        setQuoteFile(encoded);
        showToast(`Attached "${file.name}" for AI PDF extraction & Drive storage.`, "success");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "File read failed", "error");
    }
  };

  const handleAiExtractQuote = async () => {
    if (!rfqId) return;
    if (!rawQuoteText.trim() && !quoteFile) {
      showToast("Paste quotation text or upload an Excel/CSV/PDF file first.", "error");
      return;
    }
    setExtractingAi(true);
    try {
      const isPdf = quoteFile?.mimeType === "application/pdf";
      const res = await api.extractQuoteAi({
        rfq_id: rfqId,
        raw_quote_text: rawQuoteText,
        file_base64: isPdf ? quoteFile?.base64 : "",
        file_mime: isPdf ? quoteFile?.mimeType : ""
      });
      if (!res.ai_used || !res.extracted) {
        showToast(res.fallback_reason || "AI extraction unavailable. Enter line items below.", "info");
        return;
      }
      const ext = res.extracted as Record<string, unknown>;
      if (ext.quote_ref) setQuoteRef(String(ext.quote_ref));
      if (ext.payment_terms) setQuotePaymentTerms(String(ext.payment_terms));
      if (ext.delivery_days) setQuoteDeliveryDays(Number(ext.delivery_days));
      if (ext.warranty_months !== undefined) setQuoteWarrantyMonths(Number(ext.warranty_months));
      if (ext.packing_freight_inr !== undefined) setQuotePackingFreight(Number(ext.packing_freight_inr));

      const extItems = Array.isArray(ext.items) ? (ext.items as Array<Record<string, unknown>>) : [];
      if (extItems.length > 0) {
        setQuoteItemsDraft((prev) =>
          prev.map((row) => {
            const matched = extItems.find((ei) => String(ei.rfq_item_id) === row.rfq_item_id);
            if (!matched) return row;
            return {
              ...row,
              offered_spec: String(matched.offered_spec || row.offered_spec),
              unit_price_inr: Number(matched.unit_price_inr || 0),
              gst_pct: Number(matched.gst_pct ?? 18),
              compliance_flag:
                (matched.compliance_flag as "COMPLIANT" | "DEVIATION" | "NON_COMPLIANT") ||
                "COMPLIANT",
              deviation_note: String(matched.deviation_note || "")
            };
          })
        );
      }
      showToast("AI extracted quotation terms. Verify values before saving.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Extraction failed", "error");
    } finally {
      setExtractingAi(false);
    }
  };

  const handleSaveQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rfqId || !quoteSupplierId) {
      showToast("Select the quoting supplier first.", "error");
      return;
    }
    setSavingQuote(true);
    try {
      await api.submitQuotation({
        rfq_id: rfqId,
        supplier_id: quoteSupplierId,
        quote_ref: quoteRef,
        payment_terms: quotePaymentTerms,
        delivery_days: quoteDeliveryDays,
        warranty_months: quoteWarrantyMonths,
        packing_freight_inr: quotePackingFreight,
        quote_file_base64: quoteFile?.base64 || "",
        quote_file_name: quoteFile?.name || "",
        quote_file_mime: quoteFile?.mimeType || "",
        items: quoteItemsDraft
      });
      showToast("Quotation saved & ranked deterministically.", "success");
      setActiveTab("compare");
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save quotation", "error");
    } finally {
      setSavingQuote(false);
    }
  };

  const handleGenerateBrief = async (quoteId: string) => {
    setBriefLoadingId(quoteId);
    try {
      await api.generateNegotiationBrief(quoteId);
      showToast("Negotiation brief generated for buyer review.", "success");
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to draft brief", "error");
    } finally {
      setBriefLoadingId("");
    }
  };

  const handleConfirmIssuePo = async () => {
    if (!selectedQuoteForPo) return;
    setIssuingPo(true);
    try {
      const po = await api.issuePurchaseOrder({
        quote_id: selectedQuoteForPo.quote_id,
        negotiated_final_inr: negotiatedFinalInr,
        delivery_notes: deliveryNotes,
        buyer_confirmed: true
      });
      showToast(`Purchase Order ${po.po_number} issued successfully!`, "success");
      setPoConfirmOpen(false);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "PO issuance failed", "error");
    } finally {
      setIssuingPo(false);
    }
  };

  const rankedQuotations = useMemo(() => {
    if (!workspace || workspace.quotations.length === 0) return [];
    const quotes = workspace.quotations;
    const minCost = Math.min(...quotes.map((q) => Number(q.total_landed_cost_inr) || Infinity));
    const minDays = Math.min(...quotes.map((q) => Number(q.delivery_days) || Infinity));
    const totalW = Math.max(1, weights.price + weights.compliance + weights.speed + weights.reliability);

    return [...quotes]
      .map((q) => {
        const cost = Number(q.total_landed_cost_inr) || 0;
        const pScore = cost > 0 && minCost > 0 && minCost < Infinity ? Math.min(100, (minCost / cost) * 100) : 50;
        const cScore =
          q.compliance_status === "COMPLIANT" ? 100 : q.compliance_status === "PARTIAL_DEVIATION" ? 65 : 15;
        const days = Number(q.delivery_days) || 14;
        const sScore = days > 0 && minDays > 0 && minDays < Infinity ? Math.min(100, (minDays / days) * 100) : 70;
        const rScore = Number(q.supplier?.reliability_score ?? 75);
        const dynamicScore =
          Math.round(
            ((pScore * weights.price +
              cScore * weights.compliance +
              sScore * weights.speed +
              rScore * weights.reliability) /
              totalW) *
              10
          ) / 10;
        return { ...q, dynamicScore };
      })
      .sort((a, b) => b.dynamicScore - a.dynamicScore);
  }, [workspace, weights]);

  // Live deterministic savings projection for Tab 5
  const liveSavingsProjection = useMemo(() => {
    if (!workspace || !selectedQuoteForPo) return { baseline: 0, savings: 0, pct: 0 };
    const totals = workspace.quotations.map((q) => Number(q.total_landed_cost_inr) || 0);
    const maxQuote = totals.length > 1 ? Math.max(...totals) : 0;
    const baseline = Math.max(
      maxQuote,
      Number(workspace.rfq.budget_inr) || 0,
      Number(selectedQuoteForPo.total_landed_cost_inr) || 0
    );
    const savings = Math.max(0, Math.round((baseline - negotiatedFinalInr) * 100) / 100);
    const pct = baseline > 0 ? Math.round((savings / baseline) * 1000) / 10 : 0;
    return { baseline, savings, pct };
  }, [workspace, selectedQuoteForPo, negotiatedFinalInr]);

  if (loading) return <PageLoader label="Loading RFQ orchestration workspace..." />;
  if (error || !workspace) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <ErrorAlert message={error || "Workspace unavailable"} onRetry={loadWorkspace} />
      </div>
    );
  }

  const { rfq, items, shortlisted_suppliers, quotations, purchase_order } = workspace;
  const aiGaps: string[] = (() => {
    try {
      return JSON.parse(rfq.ai_gaps_json || "[]");
    } catch {
      return [];
    }
  })();

  // Always populate supplier choices for Tab 3 (Shortlisted first, then all accessible suppliers)
  const shortlistedIds = new Set(shortlisted_suppliers.map((m) => m.supplier_id));
  const shortlistedSups = shortlisted_suppliers
    .map((m) => m.supplier)
    .filter((s): s is Supplier => Boolean(s));
  const otherVisibleSups = allVisibleSuppliers.filter((s) => !shortlistedIds.has(s.supplier_id));
  const availableSuppliersForQuote = [...shortlistedSups, ...otherVisibleSups];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Link
            to={user?.role === "CUSTOMER" ? "/app/dashboard" : "/admin/operations"}
            className="text-xs font-semibold text-slate-500 hover:text-brand-600 inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </Link>
          <div className="flex flex-wrap items-center gap-2.5 mt-1">
            <span className="font-mono text-sm font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md border border-brand-200">
              {rfq.rfq_code}
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">{rfq.title}</h1>
            <StatusBadge status={rfq.status} />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {rfq.category} • Delivery: {rfq.delivery_city} • Deadline:{" "}
            {String(rfq.deadline_at).slice(0, 10)} • Budget:{" "}
            {rfq.budget_inr ? formatINR(rfq.budget_inr) : "Unspecified"}
          </p>
        </div>

        {purchase_order && (
          <div className="card-surface px-4 py-3 border-emerald-200 bg-emerald-50/70 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="text-xs">
              <p className="font-bold text-emerald-950">
                PO Issued: {purchase_order.po_number} ({formatINR(purchase_order.po_value_inr)})
              </p>
              <p className="text-emerald-800">
                Verified Savings: {formatINR(purchase_order.verified_savings_inr)}
                {purchase_order.po_pdf_url && (
                  <>
                    {" • "}
                    <a
                      href={purchase_order.po_pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold"
                    >
                      Open PO PDF
                    </a>
                  </>
                )}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Interactive Stage Stepper Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-1">
        {[
          { id: "specs" as WorkspaceTab, label: `1. Specs (${items.length})` },
          { id: "suppliers" as WorkspaceTab, label: `2. Suppliers (${shortlisted_suppliers.length})` },
          { id: "quotes" as WorkspaceTab, label: "3. Quote Intake (Excel/PDF/Email)" },
          { id: "compare" as WorkspaceTab, label: `4. Comparison Matrix (${quotations.length})` },
          { id: "negotiate" as WorkspaceTab, label: "5. Negotiation & PO Approval" }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
              activeTab === tab.id
                ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SPECS */}
      {activeTab === "specs" && (
        <div className="card-surface p-6 space-y-5">
          {aiGaps.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> AI Requirement Gaps Flagged
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {aiGaps.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Item</th>
                  <th className="py-2.5 px-3">Technical Specifications</th>
                  <th className="py-2.5 px-3">Qty</th>
                  <th className="py-2.5 px-3 text-right">Target Rate</th>
                  <th className="py-2.5 px-3 text-right">Benchmark Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it) => (
                  <tr key={it.item_id}>
                    <td className="py-3 px-3 font-mono text-xs">{it.line_no}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{it.item_name}</td>
                    <td className="py-3 px-3 text-xs text-slate-600">{it.specifications}</td>
                    <td className="py-3 px-3 font-mono text-xs">
                      {it.quantity} {it.uom}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs">
                      {it.target_unit_price_inr ? formatINR(it.target_unit_price_inr) : "—"}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-emerald-700">
                      {it.benchmark_unit_price_inr ? formatINR(it.benchmark_unit_price_inr) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {rfq.attachment_url && (
            <div className="text-xs">
              <a
                href={rfq.attachment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-600 font-semibold hover:underline inline-flex items-center gap-1"
              >
                <FileText className="w-4 h-4" /> View Attached Specification Document (Google Drive)
              </a>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SUPPLIER MATCHING & DISPATCH */}
      {activeTab === "suppliers" && (
        <div className="space-y-6">
          <div className="card-surface p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Shortlisted Suppliers</h2>
                <p className="text-xs text-slate-500">
                  Shortlist suppliers below, then confirm email dispatch via Gmail & Calendar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDispatchConfirmOpen(true)}
                disabled={
                  shortlisted_suppliers.filter((s) => s.dispatch_status === "SHORTLISTED").length === 0
                }
                className="btn-primary text-xs"
              >
                <Send className="w-4 h-4" /> Dispatch Pending RFQ Emails
              </button>
            </div>

            {shortlisted_suppliers.length === 0 ? (
              <EmptyState
                title="No suppliers shortlisted yet"
                description="Run neutral supplier discovery below to match verified vendors and your Approved Vendor List."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {shortlisted_suppliers.map((m) => (
                  <div key={m.mapping_id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {m.supplier?.company_name || m.supplier_id}
                      </p>
                      <p className="text-xs text-slate-500">
                        {m.supplier?.email} • {m.supplier?.city}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Follow-ups sent: {m.followup_count}
                      </p>
                    </div>
                    <StatusBadge status={m.dispatch_status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Neutral Supplier Discovery Engine
                </h3>
                <p className="text-xs text-slate-500">
                  Ranks suppliers strictly on category match, city proximity, verification & reliability.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleMatchSuppliers}
                  disabled={matchingBusy}
                  className="btn-secondary text-xs"
                >
                  {matchingBusy ? "Matching..." : "Find Matching Suppliers"}
                </button>
                {selectedSupIds.length > 0 && (
                  <button type="button" onClick={handleShortlist} className="btn-primary text-xs">
                    Add Selected ({selectedSupIds.length})
                  </button>
                )}
              </div>
            </div>

            {matchedSuppliers.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {matchedSuppliers.map((s) => {
                  const checked = selectedSupIds.includes(s.supplier_id);
                  return (
                    <label
                      key={s.supplier_id}
                      className={`p-4 rounded-xl border cursor-pointer flex items-start gap-3 transition-colors ${
                        checked ? "border-brand-600 bg-brand-50/40" : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="mt-1 accent-brand-600"
                        checked={checked}
                        onChange={() =>
                          setSelectedSupIds((prev) =>
                            checked
                              ? prev.filter((id) => id !== s.supplier_id)
                              : [...prev, s.supplier_id]
                          )
                        }
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900">{s.company_name}</span>
                          {String(s.is_verified).toLowerCase() === "true" && (
                            <Badge variant="success">Verified</Badge>
                          )}
                          {s.owner_company_id && <Badge variant="brand">Your AVL</Badge>}
                          {String(s.is_sponsored).toLowerCase() === "true" && (
                            <Badge variant="warning">Sponsored Disclosure</Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {s.city}, {s.state} • Reliability: {s.reliability_score}/100 • Match:{" "}
                          {s.match_score}%
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MULTI-FORMAT QUOTATION INTAKE */}
      {activeTab === "quotes" && (
        <form onSubmit={handleSaveQuotation} className="card-surface p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Quotation Intelligence Intake (Excel / CSV / PDF / Email)
              </h2>
              <p className="text-xs text-slate-500">
                Upload supplier spreadsheets (parsed locally) or PDFs, or paste email quotes for AI
                extraction and deterministic GST/landed-cost calculation.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAiExtractQuote}
              disabled={extractingAi}
              className="btn-secondary text-xs text-brand-700 border-brand-200"
            >
              <Sparkles className="w-4 h-4" />
              {extractingAi ? "Extracting..." : "Extract With AI"}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="label-text">Upload Quote (.xlsx, .xls, .csv, .pdf)</label>
              <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-slate-300 bg-white cursor-pointer hover:border-brand-400 text-xs font-semibold text-slate-700">
                <Upload className="w-4 h-4 text-brand-600" />
                {quoteFile ? quoteFile.name : "Choose Excel, CSV, or PDF (Max 4 MB)"}
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf"
                  className="hidden"
                  onChange={handleQuoteFileSelect}
                />
              </label>
            </div>
            <div>
              <label className="label-text">Or Paste Supplier Email / Quote Text</label>
              <textarea
                className="input-field py-2 text-xs min-h-[76px]"
                placeholder="Paste supplier email quote breakdown, freight, GST %, and delivery days..."
                value={rawQuoteText}
                onChange={(e) => setRawQuoteText(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="label-text">Quoting Supplier *</label>
              <select
                className="input-field"
                required
                value={quoteSupplierId}
                onChange={(e) => setQuoteSupplierId(e.target.value)}
              >
                <option value="">-- Select Supplier --</option>
                {availableSuppliersForQuote.map((s) => (
                  <option key={s.supplier_id} value={s.supplier_id}>
                    {s.company_name} ({s.city}) {shortlistedIds.has(s.supplier_id) ? "[Shortlisted]" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Quote Ref #</label>
              <input
                className="input-field font-mono"
                placeholder="QT-2025-101"
                value={quoteRef}
                onChange={(e) => setQuoteRef(e.target.value)}
              />
            </div>
            <div>
              <label className="label-text">Packing & Freight (₹)</label>
              <input
                type="number"
                min={0}
                step="any"
                className="input-field font-mono"
                value={quotePackingFreight}
                onChange={(e) => setQuotePackingFreight(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label-text">Delivery Days</label>
              <input
                type="number"
                min={1}
                className="input-field font-mono"
                value={quoteDeliveryDays}
                onChange={(e) => setQuoteDeliveryDays(Number(e.target.value))}
              />
            </div>
            <div className="lg:col-span-3">
              <label className="label-text">Payment Terms</label>
              <input
                className="input-field"
                value={quotePaymentTerms}
                onChange={(e) => setQuotePaymentTerms(e.target.value)}
              />
            </div>
            <div className="lg:col-span-2">
              <label className="label-text">Warranty (Months)</label>
              <input
                type="number"
                min={0}
                className="input-field font-mono"
                value={quoteWarrantyMonths}
                onChange={(e) => setQuoteWarrantyMonths(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Line-Item Rates & Compliance Check</h3>
            {quoteItemsDraft.map((row, idx) => (
              <div
                key={row.rfq_item_id}
                className="p-3.5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
              >
                <div className="md:col-span-3">
                  <p className="text-xs font-bold text-slate-900">{row.item_name}</p>
                  <input
                    className="input-field py-1.5 text-xs mt-1"
                    placeholder="Offered specification"
                    value={row.offered_spec}
                    onChange={(e) =>
                      setQuoteItemsDraft((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, offered_spec: e.target.value } : r))
                      )
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500">Unit Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    required
                    className="input-field py-1.5 text-xs font-mono"
                    value={row.unit_price_inr}
                    onChange={(e) =>
                      setQuoteItemsDraft((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, unit_price_inr: Number(e.target.value) } : r
                        )
                      )
                    }
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500">GST %</label>
                  <input
                    type="number"
                    min={0}
                    className="input-field py-1.5 text-xs font-mono"
                    value={row.gst_pct}
                    onChange={(e) =>
                      setQuoteItemsDraft((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, gst_pct: Number(e.target.value) } : r))
                      )
                    }
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold text-slate-500">Compliance Flag</label>
                  <select
                    className="input-field py-1.5 text-xs"
                    value={row.compliance_flag}
                    onChange={(e) =>
                      setQuoteItemsDraft((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? {
                                ...r,
                                compliance_flag: e.target.value as
                                  | "COMPLIANT"
                                  | "DEVIATION"
                                  | "NON_COMPLIANT"
                              }
                            : r
                        )
                      )
                    }
                  >
                    <option value="COMPLIANT">COMPLIANT</option>
                    <option value="DEVIATION">PARTIAL DEVIATION</option>
                    <option value="NON_COMPLIANT">NON-COMPLIANT</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold text-slate-500">Deviation Note</label>
                  <input
                    className="input-field py-1.5 text-xs"
                    placeholder="Optional deviation notes"
                    value={row.deviation_note}
                    onChange={(e) =>
                      setQuoteItemsDraft((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, deviation_note: e.target.value } : r))
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={savingQuote}>
              <FileSpreadsheet className="w-4 h-4" />
              {savingQuote ? "Calculating Landed Cost..." : "Save & Normalise Quotation"}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: DYNAMIC WEIGHTED COMPARISON MATRIX + LINE-ITEM INSPECTOR */}
      {activeTab === "compare" && (
        <div className="space-y-6">
          <div className="card-surface p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-brand-600" /> Dynamic Total-Value
                Priority Sliders
              </h2>
              <span className="text-xs text-slate-500">
                Adjust sliders to dynamically re-rank offers by price vs. compliance vs. speed.
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(
                [
                  ["price", "Landed Cost Weight"],
                  ["compliance", "Tech Compliance Weight"],
                  ["speed", "Delivery Speed Weight"],
                  ["reliability", "Supplier Reliability"]
                ] as const
              ).map(([k, label]) => (
                <div key={k} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>{label}</span>
                    <span className="font-mono text-brand-700">{weights[k]}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={weights[k]}
                    onChange={(e) => setWeights((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                    className="w-full accent-brand-600"
                  />
                </div>
              ))}
            </div>
          </div>

          {rankedQuotations.length === 0 ? (
            <EmptyState
              title="No quotations submitted yet"
              description="Use Tab 3 (Quote Intake) to parse Excel, PDF, or email quotations into this comparison matrix."
              action={
                <button type="button" onClick={() => setActiveTab("quotes")} className="btn-primary text-xs">
                  Add Supplier Quotation
                </button>
              }
            />
          ) : (
            <div className="card-surface overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 px-4">Rank & Supplier</th>
                    <th className="py-3 px-4">Compliance</th>
                    <th className="py-3 px-4 text-right">Subtotal</th>
                    <th className="py-3 px-4 text-right">Freight</th>
                    <th className="py-3 px-4 text-right">GST</th>
                    <th className="py-3 px-4 text-right">Total Landed Cost</th>
                    <th className="py-3 px-4">Lead / Terms</th>
                    <th className="py-3 px-4 text-right">Dynamic Score</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rankedQuotations.map((q, idx) => {
                    const isExpanded = expandedQuoteId === q.quote_id;
                    return (
                      <React.Fragment key={q.quote_id}>
                        <tr className={idx === 0 ? "bg-emerald-50/40" : ""}>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                                #{idx + 1}
                              </span>
                              <div>
                                <p className="font-bold text-slate-900">
                                  {q.supplier?.company_name || q.supplier_id}
                                </p>
                                <p className="text-[11px] font-mono text-slate-500">{q.quote_ref}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={q.compliance_status} />
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs">
                            {formatINR(q.subtotal_inr)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs">
                            {formatINR(q.packing_freight_inr)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs">
                            {formatINR(q.gst_total_inr)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-sm font-extrabold text-slate-900">
                            {formatINR(q.total_landed_cost_inr)}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            {q.delivery_days}d • {q.payment_terms}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-extrabold text-brand-700">
                            {q.dynamicScore}/100
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedQuoteId(isExpanded ? "" : q.quote_id)
                              }
                              className="btn-secondary py-1.5 px-2.5 text-xs"
                              title="Inspect line-item technical deviations"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                              Specs
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedQuoteForPo(q);
                                setNegotiatedFinalInr(Number(q.total_landed_cost_inr));
                                setActiveTab("negotiate");
                              }}
                              className="btn-primary py-1.5 px-3 text-xs"
                            >
                              Select
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-slate-50/80">
                            <td colSpan={9} className="p-4">
                              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                                Line-Item Technical Compliance & Pricing Breakdown
                              </p>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {q.items.map((qi) => (
                                  <div
                                    key={qi.q_item_id}
                                    className="p-3 rounded-lg bg-white border border-slate-200 text-xs space-y-1"
                                  >
                                    <div className="flex justify-between items-center gap-2">
                                      <span className="font-bold text-slate-900">
                                        {qi.offered_spec || "Offered Item"}
                                      </span>
                                      <StatusBadge status={qi.compliance_flag} />
                                    </div>
                                    <p className="font-mono text-slate-600">
                                      Unit: {formatINR(qi.unit_price_inr)} • GST {qi.gst_pct}% • Line
                                      Total: {formatINR(qi.line_total_inr)}
                                    </p>
                                    {qi.deviation_note && (
                                      <p className="text-amber-800 bg-amber-50 p-1.5 rounded">
                                        Deviation: {qi.deviation_note}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: NEGOTIATION INTELLIGENCE & BUYER PO APPROVAL */}
      {activeTab === "negotiate" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 card-surface p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                <Scale className="w-5 h-5 text-brand-600" /> Negotiation Intelligence
              </h2>
              {selectedQuoteForPo && (
                <button
                  type="button"
                  onClick={() => handleGenerateBrief(selectedQuoteForPo.quote_id)}
                  disabled={briefLoadingId === selectedQuoteForPo.quote_id}
                  className="btn-secondary text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {briefLoadingId ? "Drafting Brief..." : "Draft AI Counteroffer Brief"}
                </button>
              )}
            </div>

            {!selectedQuoteForPo ? (
              <EmptyState
                title="Select a quote to negotiate"
                description="Choose a supplier offer from the Comparison Matrix (Tab 4)."
              />
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {selectedQuoteForPo.supplier?.company_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Quoted Landed Cost: {formatINR(selectedQuoteForPo.total_landed_cost_inr)}
                    </p>
                  </div>
                  <StatusBadge status={selectedQuoteForPo.compliance_status} />
                </div>

                {(() => {
                  let brief: NegotiationBrief | null = null;
                  try {
                    if (selectedQuoteForPo.negotiation_brief) {
                      brief = JSON.parse(selectedQuoteForPo.negotiation_brief);
                    }
                  } catch {
                    brief = null;
                  }
                  if (!brief) {
                    return (
                      <p className="text-xs text-slate-500">
                        Click &ldquo;Draft AI Counteroffer Brief&rdquo; above to generate leverage
                        points and target counteroffer figures.
                      </p>
                    );
                  }
                  return (
                    <div className="p-4 rounded-xl border border-brand-200 bg-brand-50/40 space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="font-semibold text-slate-700">Suggested Target Total:</span>
                        <span className="font-mono font-bold text-brand-800">
                          {formatINR(brief.recommended_target_total_inr)}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500 mb-1">
                          Key Leverage Points
                        </p>
                        <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                          {brief.key_leverage_points?.map((pt) => <li key={pt}>{pt}</li>)}
                        </ul>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500 mb-1">
                          Suggested Counteroffer Draft (For Your Review)
                        </p>
                        <p className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 leading-relaxed">
                          {brief.suggested_counteroffer_message}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Buyer Approval & Live Savings Simulator */}
          <div className="lg:col-span-5 card-surface p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-emerald-600" /> Buyer PO Approval Gate
            </h2>

            {purchase_order ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-sm">
                <p className="font-bold text-emerald-950">PO Already Issued: {purchase_order.po_number}</p>
                <p className="text-xs text-emerald-800">
                  Final Value: {formatINR(purchase_order.po_value_inr)} • Verified Savings:{" "}
                  {formatINR(purchase_order.verified_savings_inr)}
                </p>
                <Link to="/app/pos" className="btn-primary text-xs mt-2">
                  Track Delivery in Purchase Orders
                </Link>
              </div>
            ) : selectedQuoteForPo ? (
              <div className="space-y-4">
                <div>
                  <label className="label-text">Final Agreed Landed Cost (INR)</label>
                  <input
                    type="number"
                    min={1}
                    step="any"
                    className="input-field font-mono"
                    value={negotiatedFinalInr}
                    onChange={(e) => setNegotiatedFinalInr(Number(e.target.value))}
                  />
                </div>

                {/* Live Projected Savings Simulator */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-emerald-900">Baseline Benchmark:</span>
                    <span className="font-mono font-semibold text-emerald-950">
                      {formatINR(liveSavingsProjection.baseline)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold text-emerald-900">Projected Verified Savings:</span>
                    <span className="font-mono font-extrabold text-emerald-700">
                      {formatINR(liveSavingsProjection.savings)} ({liveSavingsProjection.pct}%)
                    </span>
                  </div>
                </div>

                <div>
                  <label className="label-text">Delivery / PO Special Instructions</label>
                  <textarea
                    className="input-field min-h-[80px] text-xs"
                    placeholder="Gate entry hours, test certificates required with challan..."
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                  />
                </div>

                {user?.role === "OPS_ADMIN" ? (
                  <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                    Operations Admins prepare comparisons; only the authorised Buyer (CUSTOMER) can
                    confirm financial PO issuance.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPoConfirmOpen(true)}
                    className="btn-primary w-full"
                  >
                    Approve & Issue Purchase Order
                  </button>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Select a quotation first.</p>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={dispatchConfirmOpen}
        onClose={() => setDispatchConfirmOpen(false)}
        onConfirm={handleConfirmDispatch}
        loading={dispatchBusy}
        title="Confirm Automated RFQ Email Dispatch"
        description="This will send formal RFQ enquiry emails via Gmail to all newly shortlisted suppliers and create a Google Calendar deadline reminder. Proceed?"
        confirmLabel="Dispatch RFQ Emails"
      />

      <ConfirmDialog
        open={poConfirmOpen}
        onClose={() => setPoConfirmOpen(false)}
        onConfirm={handleConfirmIssuePo}
        loading={issuingPo}
        title="Authorise Purchase Order Issuance"
        description={`You are authorising Purchase Order for ${formatINR(
          negotiatedFinalInr
        )} to ${
          selectedQuoteForPo?.supplier?.company_name || "selected supplier"
        }. This generates a PDF PO in Drive and dispatches it to the supplier.`}
        confirmLabel="Confirm & Issue PO"
      />
    </div>
  );
};

/* ==========================================================================
   3. PURCHASE ORDERS & DELIVERY TRACKING PAGE (/app/pos)
   ========================================================================== */

export const PurchaseOrdersPage: React.FC = () => {
  const { showToast } = useToast();
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const loadPos = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPos(await api.listPurchaseOrders());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load POs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPos();
  }, [loadPos]);

  const handleStatusUpdate = async (poId: string, status: string, rating?: number) => {
    setUpdatingId(poId);
    try {
      await api.updatePoDelivery({ po_id: poId, status, buyer_rating: rating });
      showToast("Purchase Order delivery status updated.", "success");
      await loadPos();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    } finally {
      setUpdatingId("");
    }
  };

  if (loading) return <PageLoader label="Loading Purchase Orders..." />;
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <ErrorAlert message={error} onRetry={loadPos} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Purchase Orders & Delivery Tracking</h1>
        <p className="text-sm text-slate-500">
          Monitor supplier dispatch milestones, download PO PDFs, and rate delivery performance.
        </p>
      </div>

      {pos.length === 0 ? (
        <EmptyState
          icon={<Mail className="w-6 h-6" />}
          title="No Purchase Orders issued yet"
          description="Approve a winning quotation inside an RFQ Workspace to issue your first Purchase Order."
          action={
            <Link to="/app/dashboard" className="btn-primary text-xs">
              View Active RFQs
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {pos.map((po) => (
            <div key={po.po_id} className="card-surface p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-brand-700">{po.po_number}</span>
                  <StatusBadge status={po.status} />
                  {po.po_pdf_url && (
                    <a
                      href={po.po_pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      PDF Document ↗
                    </a>
                  )}
                </div>
                <p className="text-sm font-bold text-slate-900">
                  Supplier: {po.supplier_name || po.supplier_id}
                </p>
                <p className="text-xs text-slate-500">
                  PO Value: <strong className="font-mono">{formatINR(po.po_value_inr)}</strong> •
                  Verified Savings:{" "}
                  <strong className="font-mono text-emerald-700">
                    {formatINR(po.verified_savings_inr)}
                  </strong>{" "}
                  • Expected Delivery: {po.expected_delivery_date}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {po.status !== "DELIVERED" && po.status !== "CLOSED" && (
                  <>
                    <button
                      type="button"
                      disabled={updatingId === po.po_id}
                      onClick={() => handleStatusUpdate(po.po_id, "IN_TRANSIT")}
                      className="btn-secondary text-xs py-1.5 px-3"
                    >
                      Mark In Transit
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === po.po_id}
                      onClick={() => handleStatusUpdate(po.po_id, "DELIVERED", 5)}
                      className="btn-primary text-xs py-1.5 px-3"
                    >
                      Confirm Delivered (5★)
                    </button>
                  </>
                )}
                {po.buyer_rating && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> {po.buyer_rating}/5
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
