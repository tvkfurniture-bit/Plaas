import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Search
} from "lucide-react";
import { PROCUREMENT_CATEGORIES, SERVICE_MODULES } from "../../config/constants";
import { Badge, ShareButtons } from "../../components/ui/CommonUI";
import { useAuth } from "../../context/AuthContext";

export const ServicesPage: React.FC = () => {
  const [query, setQuery] = useState("");
  const { publicConfig } = useAuth();

  const filtered = SERVICE_MODULES.filter((m) => {
    if (!query.trim()) return true;
    const hay = `${m.title} ${m.shortDesc} ${m.agentGroup} ${m.suitability}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase());
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <Badge variant="brand">Platform Capabilities</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Modular Procurement Intelligence & Automation
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Every PIaaS subscription activates coordinated intelligence modules spanning RFQ
            drafting, neutral supplier discovery, multi-format quote extraction, and PO governance.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="search"
            className="input-field pl-9"
            placeholder="Filter modules or agents..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((mod) => (
          <div key={mod.slug} className="card-surface-hover p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700">
                  <Cpu className="w-4 h-4" /> {mod.agentGroup}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{mod.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{mod.shortDesc}</p>
              <div className="pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Key Deliverables
                </p>
                <ul className="space-y-1">
                  {mod.outputs.slice(0, 3).map((out) => (
                    <li key={out} className="text-xs text-slate-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      {out}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <Link
                to={`/services/${mod.slug}`}
                className="text-sm font-semibold text-brand-600 hover:text-brand-800 inline-flex items-center gap-1"
              >
                Scope & Specs <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/register" className="btn-secondary py-1.5 px-3 text-xs">
                Start Pilot
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="card-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Supported Initial Procurement Categories</h3>
          <p className="text-xs text-slate-500 mt-1">
            {PROCUREMENT_CATEGORIES.join(" • ")}
          </p>
        </div>
        <ShareButtons
          title="Explore PIaaS Procurement Intelligence Modules"
          whatsappNumber={publicConfig.settings.whatsapp_number}
        />
      </div>
    </div>
  );
};

export const ServiceDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { publicConfig } = useAuth();
  const mod = SERVICE_MODULES.find((m) => m.slug === slug) || SERVICE_MODULES[0];
  const related = SERVICE_MODULES.filter((m) => m.slug !== mod.slug).slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all services
      </Link>

      <div className="card-surface p-6 sm:p-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="brand">{mod.agentGroup}</Badge>
          <ShareButtons
            title={`PIaaS Module: ${mod.title}`}
            whatsappNumber={publicConfig.settings.whatsapp_number}
          />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{mod.title}</h1>
        <p className="text-base text-slate-600 leading-relaxed">{mod.shortDesc}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Accepted Inputs
            </h2>
            <ul className="space-y-2">
              {mod.inputs.map((inp) => (
                <li key={inp} className="text-sm text-slate-700 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-600 shrink-0" />
                  {inp}
                </li>
              ))}
            </ul>
          </div>
          <div className="p-5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-900">
              Verified Outputs
            </h2>
            <ul className="space-y-2">
              {mod.outputs.map((out) => (
                <li key={out} className="text-sm text-emerald-950 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  {out}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">Business Benefits</h2>
          <ul className="space-y-2">
            {mod.benefits.map((b) => (
              <li key={b} className="text-sm text-slate-700 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                {b}
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 rounded-xl bg-brand-50 border border-brand-200 text-sm text-brand-950">
          <strong>Best Suited For:</strong> {mod.suitability}
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link to="/register" className="btn-primary">
            Activate in 14-Day Pilot <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/pricing" className="btn-secondary">
            Compare Plans
          </Link>
        </div>
      </div>

      {/* Related Offerings */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Related Capabilities</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {related.map((rel) => (
            <Link key={rel.slug} to={`/services/${rel.slug}`} className="card-surface-hover p-4 space-y-2">
              <p className="text-xs font-bold text-brand-700">{rel.agentGroup}</p>
              <p className="text-sm font-bold text-slate-900">{rel.title}</p>
              <p className="text-xs text-slate-500 line-clamp-2">{rel.shortDesc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
