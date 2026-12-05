import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Mail,
  MessageSquare,
  Search,
  Shield,
  Sparkles
} from "lucide-react";
import { buildWhatsAppUrl, FAQS_LIST, TARGET_SECTORS } from "../../config/constants";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Badge, useToast } from "../../components/ui/CommonUI";

export const AboutPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
    <div className="space-y-3">
      <Badge variant="brand">About PIaaS</Badge>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
        Transforming Purchasing Into a Continuously Optimised Function
      </h1>
      <p className="text-base text-slate-600 leading-relaxed">
        Procurement Intelligence As a Service (PIaaS) replaces manual, fragmented, and
        relationship-driven buying with structured requirement intelligence, neutral supplier
        discovery, transparent landed-cost benchmarking, and auditable purchase governance.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="card-surface p-6 space-y-3">
        <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
          <Globe className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">India-First to Global Infrastructure</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Starting with industrial consumables, MRO spares, electrical, mechanical, and
          construction categories in India, PIaaS is architected to expand across the Middle East,
          Southeast Asia, Europe, and international trade corridors.
        </p>
      </div>
      <div className="card-surface p-6 space-y-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <Shield className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Uncompromising Ranking Neutrality</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Suppliers are ranked on technical compliance, total landed cost, lead time, and
          historical delivery reliability. Supplier participation fees never buy top placement, and
          any future sponsored listings are clearly disclosed.
        </p>
      </div>
    </div>

    <div className="card-surface p-6 sm:p-8 space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Market Validation & Long-Term Vision</h2>
      <p className="text-sm text-slate-600 leading-relaxed">
        Our initial deployment focuses on measurable pilot validation—reducing quotation turnaround
        times, improving supplier response rates, verifying technical compliance accuracy, and
        delivering auditable landed-cost savings before scaling autonomous procurement workflows.
      </p>
      <div className="pt-2 flex flex-wrap gap-3">
        <Link to="/register" className="btn-primary">
          Join Pilot Program <ArrowRight className="w-4 h-4" />
        </Link>
        <Link to="/contact" className="btn-secondary">
          Speak With Our Team
        </Link>
      </div>
    </div>
  </div>
);

export const HowItWorksPage: React.FC = () => {
  const agents = [
    ["1. Requirement Intelligence", "Parses raw requirements, flags missing technical parameters, and builds standardised RFQ line items."],
    ["2. Supplier Discovery", "Matches category, location, and buyer Approved Vendor Lists (AVL) using neutral merit scoring."],
    ["3. Supplier Verification", "Tracks GSTIN, certifications, responsiveness, and historical delivery performance."],
    ["4. Automated RFQ Distribution", "Dispatches formatted enquiries via Gmail, creates Calendar deadlines, and runs T+48h follow-ups."],
    ["5. Quotation Intelligence", "Extracts PDF, Excel/CSV, and email quotations into normalised comparison tables."],
    ["6. Technical Compliance Intelligence", "Flags line-item spec deviations and non-compliant offers automatically."],
    ["7. Commercial Intelligence", "Deterministically computes unit totals, GST, packing/freight, warranty, and total landed cost."],
    ["8. Price Benchmarking", "Compares current offers against historical item pricing and target budgets."],
    ["9. Negotiation Intelligence", "Drafts supplier-specific counteroffer targets and leverage points for buyer approval."],
    ["10. Purchase Order Management", "Generates buyer-approved PO PDFs in Google Drive and tracks delivery milestones."],
    ["11. Supplier Performance Intelligence", "Updates supplier reliability scores from real delivery timeliness and buyer ratings."]
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="max-w-3xl space-y-3">
        <Badge variant="brand">11-Agent Procurement Architecture</Badge>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          How PIaaS Automates the Procurement Lifecycle
        </h1>
        <p className="text-base text-slate-600">
          Submit requirements via Web Portal, Email intake (<code>[PIaaS-RFQ-INTAKE]</code>), or
          structured WhatsApp templates. Automation handles up to 90%+ of administrative steps
          while you retain strict approval authority over shortlists, counteroffers, and POs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {agents.map(([title, desc]) => (
          <div key={title} className="card-surface p-5 space-y-2">
            <div className="flex items-center gap-2 text-brand-700 font-bold text-sm">
              <Sparkles className="w-4 h-4 shrink-0" /> {title}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <div className="card-surface p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-50/50 border-brand-200">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Human-In-The-Loop Governance</h2>
          <p className="text-sm text-slate-600 mt-1">
            Technical ambiguities, verification exceptions, negotiation sign-offs, and Purchase
            Orders always pause for authorised human approval.
          </p>
        </div>
        <Link to="/register" className="btn-primary shrink-0">
          Start Free Pilot
        </Link>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { publicConfig } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    company_name: "",
    contact_name: "",
    email: "",
    phone: "",
    industry: TARGET_SECTORS[0] as string,
    monthly_spend_band: "₹5L – ₹25L / month",
    referral_code: searchParams.get("ref") || "",
    notes: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.submitLead({ ...form, source: "WEB" });
      setSubmittedId(res.lead_id);
      showToast("Enquiry submitted. Our team will contact you shortly.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to submit enquiry", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          <Badge variant="brand">Contact & Pilot Onboarding</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Schedule a Pilot or Submit a Sample RFQ
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Interested in testing PIaaS on real industrial or commercial RFQs? Share your purchasing
            profile and we will help you set up your pilot workspace.
          </p>

          <div className="card-surface p-5 space-y-3 text-sm">
            {publicConfig.settings.support_email && (
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail className="w-4 h-4 text-brand-600" />
                <a href={`mailto:${publicConfig.settings.support_email}`} className="hover:underline">
                  {publicConfig.settings.support_email}
                </a>
              </div>
            )}
            <a
              href={buildWhatsAppUrl(
                publicConfig.settings.whatsapp_number,
                "Hello PIaaS Team, we want to discuss a procurement pilot."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary w-full justify-center text-emerald-700 border-emerald-200 hover:bg-emerald-50"
            >
              <MessageSquare className="w-4 h-4" /> Chat via WhatsApp Template
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 card-surface p-6 sm:p-8">
          {submittedId ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-bold text-slate-900">Pilot Enquiry Received</h2>
              <p className="text-sm text-slate-600">
                Reference ID: <span className="font-mono font-bold">{submittedId}</span>. You can
                also register directly right now to access your buyer portal.
              </p>
              <div className="pt-2">
                <Link to="/register" className="btn-primary">
                  Create Buyer Account Now
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Request Pilot Onboarding</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Company Name *</label>
                  <input
                    className="input-field"
                    required
                    value={form.company_name}
                    onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Contact Person *</label>
                  <input
                    className="input-field"
                    required
                    value={form.contact_name}
                    onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Business Email *</label>
                  <input
                    type="email"
                    className="input-field"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Phone / WhatsApp</label>
                  <input
                    className="input-field"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Industry Sector</label>
                  <select
                    className="input-field"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  >
                    {TARGET_SECTORS.map((sec) => (
                      <option key={sec} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Monthly Spend Band</label>
                  <select
                    className="input-field"
                    value={form.monthly_spend_band}
                    onChange={(e) => setForm({ ...form, monthly_spend_band: e.target.value })}
                  >
                    <option>Under ₹5L / month</option>
                    <option>₹5L – ₹25L / month</option>
                    <option>₹25L – ₹1Cr / month</option>
                    <option>Above ₹1Cr / month</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label-text">Referral Code (Optional)</label>
                <input
                  className="input-field font-mono uppercase"
                  placeholder="PI-XXXXXX"
                  value={form.referral_code}
                  onChange={(e) => setForm({ ...form, referral_code: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Primary Purchasing Challenges / Requirements</label>
                <textarea
                  className="input-field min-h-[96px]"
                  placeholder="Tell us about your key categories, monthly RFQ count, or current supplier bottlenecks..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary w-full" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Pilot Enquiry"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const [search, setSearch] = useState("");
  const filtered = FAQS_LIST.filter(
    (f) =>
      !search.trim() ||
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2">
        <Badge variant="brand">Help Centre</Badge>
        <h1 className="text-3xl font-extrabold text-slate-900">Frequently Asked Questions</h1>
      </div>
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="search"
          className="input-field pl-9"
          placeholder="Search questions about PO approvals, ranking neutrality, billing..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="space-y-4">
        {filtered.map((f) => (
          <div key={f.q} className="card-surface p-6">
            <h2 className="text-base font-bold text-slate-900">{f.q}</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <div className="card-surface p-6 sm:p-10 space-y-5 text-sm text-slate-700 leading-relaxed">
      <h1 className="text-2xl font-extrabold text-slate-900">Terms and Conditions</h1>
      <p>
        <strong>1. Decision-Support & Buyer Authority:</strong> PIaaS provides structured
        procurement intelligence, supplier discovery, quotation normalisation, and recommendation
        scoring. All supplier selections, counteroffers, contracts, and Purchase Orders remain
        solely under the authorised buyer&apos;s approval and commercial responsibility.
      </p>
      <p>
        <strong>2. Neutral Ranking Pledge:</strong> Supplier rankings are computed deterministically
        from specification compliance, landed cost, lead time, and historical performance metrics.
        Any paid sponsored placement is clearly disclosed and separated from merit scoring.
      </p>
      <p>
        <strong>3. Billing, Taxes & Verified Savings:</strong> Subscription fees, transaction fees,
        and verified-savings fees are calculated deterministically and billed in INR plus applicable
        GST. Verified Savings equal Baseline Cost minus Final Approved Landed Cost.
      </p>
      <p>
        <strong>4. Acceptable Use:</strong> Users must provide accurate business registration
        details and must not attempt cross-tenant data access, automated scraping, or misuse of
        dispatch channels.
      </p>
    </div>
  </div>
);

export const PrivacyPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <div className="card-surface p-6 sm:p-10 space-y-5 text-sm text-slate-700 leading-relaxed">
      <h1 className="text-2xl font-extrabold text-slate-900">Privacy Policy</h1>
      <p>
        <strong>1. Tenant Data Isolation:</strong> Company profiles, RFQs, Approved Vendor Lists,
        quotations, Purchase Orders, and invoices are isolated per company ID in our Google Sheets
        and Google Drive storage architecture, enforced server-side via role-based access control.
      </p>
      <p>
        <strong>2. AI Processing Disclosure (Google Gemini Free Tier):</strong> When AI-assisted
        requirement analysis, quotation parsing, or negotiation drafting is triggered, relevant
        textual/document inputs are processed via Google Gemini API. Buyers should avoid submitting
        classified defense or strictly regulated personal data unless operating on a dedicated
        enterprise cloud agreement.
      </p>
      <p>
        <strong>3. Security & Auditability:</strong> Passwords are stored exclusively as salted
        multi-round cryptographic hashes. Administrative actions and financial approvals are logged
        in immutable audit trails.
      </p>
    </div>
  </div>
);
