import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Linkedin,
  MessageSquare,
  Server,
  ShieldCheck,
  Twitter,
  Youtube
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { buildWhatsAppUrl, getGasApiUrl, setGasApiUrlOverride } from "../../config/constants";
import { checkGasHealth } from "../../services/api";
import { Modal, useToast } from "../ui/CommonUI";

export const Footer: React.FC = () => {
  const { publicConfig, refreshPublicConfig } = useAuth();
  const { showToast } = useToast();
  const [connOpen, setConnOpen] = useState(false);
  const [urlInput, setUrlInput] = useState(() => getGasApiUrl());
  const [testing, setTesting] = useState(false);
  const [healthResult, setHealthResult] = useState<string>("");

  const s = publicConfig.settings;
  const whatsappHref = buildWhatsAppUrl(
    s.whatsapp_number,
    "Hello PIaaS Team, I would like to submit a purchase requirement for evaluation."
  );

  const handleTestAndSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setHealthResult("");
    try {
      const res = await checkGasHealth(urlInput);
      setGasApiUrlOverride(urlInput);
      await refreshPublicConfig();
      setHealthResult(
        `Connected (${res.app}) | DB Initialized: ${res.db_initialized ? "Yes" : "No"} | Gemini AI: ${
          res.gemini_configured ? "Configured" : "Fallback Mode"
        }`
      );
      showToast("Apps Script backend connected successfully.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Connection failed", "error");
    } finally {
      setTesting(false);
    }
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Summary */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="text-lg font-extrabold text-white">PIaaS</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              AI-powered procurement intelligence and purchasing optimisation platform. Built for
              industrial, EPC, construction, healthcare, retail, and SME buyers.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={s.social_linkedin || "https://www.linkedin.com"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href={s.social_x || "https://x.com"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X"
                className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href={s.social_youtube || "https://www.youtube.com"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Intake"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-900/50 hover:bg-emerald-800/70 text-emerald-300 text-xs font-semibold transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" /> WhatsApp RFQ
              </a>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
              <li><Link to="/services" className="hover:text-white transition-colors">Services & AI Agents</Link></li>
              <li><Link to="/pricing" className="hover:text-white transition-colors">Pricing & ROI Calculator</Link></li>
            </ul>
          </div>

          {/* Company & Support */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Company & Access</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-white transition-colors">About PIaaS</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact & Pilot Program</Link></li>
              <li><Link to="/faqs" className="hover:text-white transition-colors">FAQs</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Customer Registration</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Customer Login</Link></li>
              <li><Link to="/admin/login" className="hover:text-white transition-colors text-slate-400">Admin Command Centre</Link></li>
            </ul>
          </div>

          {/* Governance & Connection */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Governance & Legal</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms & Conditions</Link></li>
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              {s.support_email && (
                <li className="text-xs text-slate-400 pt-1">
                  Support: <a href={`mailto:${s.support_email}`} className="text-brand-400 hover:underline">{s.support_email}</a>
                </li>
              )}
            </ul>
            <button
              type="button"
              onClick={() => setConnOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300"
            >
              <Server className="w-3.5 h-3.5 text-brand-400" />
              {getGasApiUrl() ? "Backend Configured" : "Connect Apps Script"}
            </button>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {s.company_legal_name}. All rights reserved.</p>
          <p>
            Ranking Neutrality Pledge: Supplier participation never overrides merit-based total value scoring.
          </p>
        </div>
      </div>

      {/* Apps Script Connection Diagnostic Modal */}
      <Modal
        open={connOpen}
        onClose={() => setConnOpen(false)}
        title="Google Apps Script Backend Connection"
      >
        <form onSubmit={handleTestAndSaveUrl} className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Enter your deployed Google Apps Script Web App URL (ending in <code>/exec</code>). This
            connects the static GitHub Pages frontend to your authoritative Google Sheets & Drive backend.
          </p>
          <div>
            <label className="label-text">Apps Script Web App URL</label>
            <input
              type="url"
              className="input-field font-mono text-xs"
              placeholder="https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              required
            />
          </div>
          {healthResult && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{healthResult}</span>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setConnOpen(false)}>
              Close
            </button>
            <button type="submit" className="btn-primary" disabled={testing}>
              {testing ? "Testing..." : "Test & Save Connection"}
            </button>
          </div>
        </form>
      </Modal>
    </footer>
  );
};
