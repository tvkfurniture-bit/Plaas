import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck
} from "lucide-react";
import {
  FAQS_LIST,
  PROCUREMENT_CATEGORIES,
  SERVICE_MODULES,
  TARGET_SECTORS
} from "../../config/constants";
import { Badge, ShareButtons } from "../../components/ui/CommonUI";
import { useAuth } from "../../context/AuthContext";

const AGENT_STEPS = [
  {
    id: "intake",
    step: "01",
    title: "Requirement & Gap Intelligence",
    agents: "Requirement Intelligence Agent",
    summary:
      "Converts web forms, emails, or structured WhatsApp notes into line-item RFQs while flagging missing voltage, grade, tolerance, or IS/IEC standards.",
    outputs: ["Standardised Line Items", "Missing Spec Chips", "Inconsistency Alerts"]
  },
  {
    id: "sourcing",
    step: "02",
    title: "Supplier Discovery & Automated Dispatch",
    agents: "Discovery, Verification & RFQ Distribution Agents",
    summary:
      "Matches your Approved Vendor List and platform-verified suppliers using neutral scoring, dispatches tracked RFQs via Gmail, and automates T+48h follow-ups.",
    outputs: ["Neutral Supplier Shortlist", "Calendar Deadlines", "Automated Follow-ups"]
  },
  {
    id: "comparison",
    step: "03",
    title: "Quotation, Compliance & Landed Cost Matrix",
    agents: "Quotation, Compliance, Commercial & Benchmark Agents",
    summary:
      "Extracts Excel, CSV, PDF, and email quotes into a side-by-side matrix comparing unit price, GST, freight, warranty, technical deviations, and historical benchmarks.",
    outputs: ["Deterministic Landed Cost", "Spec Deviation Flags", "Dynamic Value Weighting"]
  },
  {
    id: "execution",
    step: "04",
    title: "Negotiation, Buyer PO Approval & Delivery",
    agents: "Negotiation, PO Management & Performance Agents",
    summary:
      "Drafts supplier-specific counteroffers, generates PO PDFs only after explicit buyer confirmation, tracks delivery SLAs, and updates supplier reliability scores.",
    outputs: ["Counteroffer Briefs", "Buyer-Approved PO PDF", "Verified Savings Ledger"]
  }
];

export const HomePage: React.FC = () => {
  const { publicConfig } = useAuth();
  const [activeAgentIdx, setActiveAgentIdx] = useState(0);
  const currentStep = AGENT_STEPS[activeAgentIdx];

  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-brand-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 border border-brand-400/30 text-brand-200 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Procurement Intelligence As a Service (PIaaS)
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12]">
                Procure the right products, from verified suppliers, at the{" "}
                <span className="text-brand-400">lowest total landed value.</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                Transform manual RFQ chasing, fragmented Excel comparisons, and ad-hoc supplier
                coordination into an automated, data-driven procurement engine—while keeping final
                negotiations and Purchase Orders under your explicit approval.
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link to="/register" className="btn-primary py-3 px-6 text-base">
                  Start 14-Day Pilot <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/how-it-works"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-600 bg-slate-800/70 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  Explore Workflow
                </Link>
                <Link
                  to="/pricing"
                  className="text-sm font-semibold text-brand-300 hover:text-white px-2"
                >
                  View INR Plans & ROI →
                </Link>
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-6 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Human-Approved POs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-brand-400" /> Neutral Supplier Ranking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-sky-400" /> Isolated Tenant Data
                </span>
              </div>
            </div>

            {/* Interactive Lifecycle Preview Illustration */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-400">
                      11-Agent Orchestration Model
                    </p>
                    <p className="text-sm font-bold text-white mt-0.5">
                      End-to-End Automated Lifecycle
                    </p>
                  </div>
                  <Badge variant="brand">Illustrative Flow</Badge>
                </div>
                <div className="space-y-2.5">
                  {[
                    { icon: Bot, label: "1. Requirement Intelligence", desc: "Auto-structures specs & flags gaps" },
                    { icon: Building2, label: "2. Supplier Match & RFQ Blast", desc: "Shortlists verified & AVL vendors" },
                    { icon: FileSpreadsheet, label: "3. Quote & Compliance Matrix", desc: "Excel/PDF/Email -> Landed Cost" },
                    { icon: BarChart3, label: "4. Benchmarking & Negotiation", desc: "Data-backed counteroffer briefs" },
                    { icon: Truck, label: "5. Buyer-Approved PO & SLA", desc: "PO PDF, delivery alerts & ratings" }
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/70 border border-slate-700/60"
                    >
                      <div className="w-8 h-8 rounded-lg bg-brand-600/20 text-brand-300 flex items-center justify-center shrink-0">
                        <row.icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{row.label}</p>
                        <p className="text-[11px] text-slate-400 truncate">{row.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Dynamic Lifecycle Explorer */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <Badge variant="brand">How PIaaS Works</Badge>
          <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900">
            Automate 90%+ of repetitive purchasing administration
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Select any stage below to inspect how specialised AI agents and deterministic checks
            coordinate from requirement intake to delivery monitoring.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {AGENT_STEPS.map((st, idx) => {
              const active = idx === activeAgentIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveAgentIdx(idx)}
                  className={`text-left p-4 rounded-xl border transition-all ${
                    active
                      ? "bg-white border-brand-600 shadow-elevated ring-1 ring-brand-600/20"
                      : "bg-white/70 border-slate-200 hover:bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                        active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {st.step}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{st.title}</p>
                      <p className="text-xs text-slate-500">{st.agents}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 card-surface p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-md">
                STAGE {currentStep.step}
              </span>
              <span className="text-xs font-semibold text-slate-500">{currentStep.agents}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">{currentStep.title}</h3>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{currentStep.summary}</p>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Automated Outputs
              </p>
              <div className="flex flex-wrap gap-2">
                {currentStep.outputs.map((out) => (
                  <span
                    key={out}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> {out}
                  </span>
                ))}
              </div>
            </div>
            <div className="pt-2">
              <Link to="/services" className="text-sm font-semibold text-brand-600 hover:underline inline-flex items-center gap-1">
                Inspect all 6 platform modules <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Differentiators */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Total Value Intelligence — Never Just the Lowest Unit Price
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Cheap unit quotes often hide high freight, non-compliant materials, or late deliveries.
              PIaaS models total landed cost and technical compliance deterministically.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-surface p-6 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                <Scale className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Neutral Merit Ranking</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Supplier ranking is strictly deterministic based on compliance, landed cost, lead
                time, and verified reliability. Sponsored placements never skew rankings.
              </p>
            </div>
            <div className="card-surface p-6 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Strict Human Approval Gates</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                AI drafts requirements, extracts quotes, and prepares counteroffers—but only
                authorised buyers can dispatch RFQs or approve Purchase Orders.
              </p>
            </div>
            <div className="card-surface p-6 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Deterministic Financial Math</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                All GST calculations, packing/freight additions, invoice totals, and verified savings
                deltas run via auditable deterministic formulas—never LLM guesswork.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Target Sectors & Initial Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="card-surface p-6 sm:p-8">
            <h3 className="text-lg font-bold text-slate-900 mb-3">Target Customer Sectors</h3>
            <p className="text-sm text-slate-600 mb-4">
              Engineered for Indian industrial and commercial purchasing teams, scaling globally:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TARGET_SECTORS.map((sec) => (
                <div
                  key={sec}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  {sec}
                </div>
              ))}
            </div>
          </div>

          <div className="card-surface p-6 sm:p-8">
            <h3 className="text-lg font-bold text-slate-900 mb-3">Initial Core Categories</h3>
            <p className="text-sm text-slate-600 mb-4">
              Dynamic specification templates adapt intake fields automatically for each category:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PROCUREMENT_CATEGORIES.map((cat) => (
                <div
                  key={cat}
                  className="px-3 py-2 rounded-lg bg-brand-50/60 border border-brand-200 text-xs font-semibold text-brand-900"
                >
                  {cat}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Service Highlights Preview */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Platform Capabilities</h2>
              <p className="text-sm text-slate-600 mt-1">
                Modular intelligence covering every purchasing checkpoint.
              </p>
            </div>
            <Link to="/services" className="btn-secondary text-xs">
              View All Services
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICE_MODULES.map((mod) => (
              <Link
                key={mod.slug}
                to={`/services/${mod.slug}`}
                className="card-surface-hover p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                    {mod.agentGroup}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-slate-900">{mod.title}</h3>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{mod.shortDesc}</p>
                </div>
                <span className="text-xs font-semibold text-brand-700 inline-flex items-center gap-1">
                  Inspect scope <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Honest Pilot Trust & Validation Section (Zero Fabricated Testimonials) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="card-surface p-6 sm:p-8 bg-gradient-to-br from-white to-slate-50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
                <Award className="w-4 h-4" /> Transparent Pilot Program Status
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Verified Customer Case Studies & Testimonials (Pilot Cohort Open)
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                We never publish fabricated testimonials or unverified savings claims. Verified
                customer reviews, quotation turnaround benchmarks, and audited savings figures from
                our initial 20-RFQ validation cohort will be published here once confirmed by
                participating buyers.
              </p>
            </div>
            <div className="shrink-0">
              <Link to="/contact" className="btn-primary">
                Join 20-RFQ Validation Pilot
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Preview & CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-12">
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
            <Link to="/faqs" className="text-sm font-semibold text-brand-600 hover:underline">
              All FAQs →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS_LIST.slice(0, 4).map((f) => (
              <div key={f.q} className="card-surface p-5">
                <h3 className="text-sm font-bold text-slate-900">{f.q}</h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-brand-900 text-white p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Ready to automate your next purchase requirement?
            </h2>
            <p className="text-sm text-brand-100">
              Register your company in under 2 minutes, submit a real RFQ, and test structured
              supplier comparison during your 14-day pilot.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
            <Link to="/register" className="btn-primary bg-white text-brand-900 hover:bg-brand-50">
              Create Buyer Account
            </Link>
            <ShareButtons
              title="PIaaS — AI-Powered Procurement Intelligence Platform"
              whatsappNumber={publicConfig.settings.whatsapp_number}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
