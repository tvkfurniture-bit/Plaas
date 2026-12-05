import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calculator, CheckCircle2, FileBarChart2, Scale } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { FAQS_LIST, formatINR } from "../../config/constants";
import { Badge, ShareButtons } from "../../components/ui/CommonUI";

export const PricingPage: React.FC = () => {
  const { publicConfig, user } = useAuth();
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");

  // Interactive Deterministic ROI Estimator inputs
  const [monthlySpendInr, setMonthlySpendInr] = useState<number>(1500000);
  const [rfqsPerMonth, setRfqsPerMonth] = useState<number>(20);
  const [assumedSavingsPct, setAssumedSavingsPct] = useState<number>(4);

  const plans = publicConfig.plans;
  const gstPct = Number(publicConfig.settings.gst_rate_pct || 18);
  const reportFee = Number(publicConfig.settings.supplier_report_fee_inr || 5000);

  const roiCalculation = useMemo(() => {
    const selectedPlan =
      plans.find((p) => Number(p.rfq_limit_monthly) >= rfqsPerMonth) || plans[plans.length - 1];
    const subCost = Number(selectedPlan?.monthly_price_inr || 20000);
    const grossSavings = Math.round((monthlySpendInr * assumedSavingsPct) / 100);
    const txnFee = Math.round((monthlySpendInr * Number(selectedPlan?.txn_fee_pct || 1)) / 100);
    const savFee = Math.round((grossSavings * Number(selectedPlan?.savings_fee_pct || 8)) / 100);
    const totalPlatformCost = subCost + txnFee + savFee;
    const netBenefit = grossSavings - totalPlatformCost;
    const estimatedAdminHoursSaved = Math.round(rfqsPerMonth * 3.5);
    return {
      planName: selectedPlan?.name || "Professional",
      subCost,
      grossSavings,
      txnFee,
      savFee,
      totalPlatformCost,
      netBenefit,
      estimatedAdminHoursSaved
    };
  }, [plans, monthlySpendInr, rfqsPerMonth, assumedSavingsPct]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      {/* Header & Billing Cycle Toggle */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="brand">Transparent INR Pricing</Badge>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          Predictable Subscriptions Aligned With Verified Savings
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Start with a 14-day pilot. All prices below exclude applicable {gstPct}% GST and are
          invoiced transparently with full PO-level breakdowns.
        </p>
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 border border-slate-300">
          <button
            type="button"
            onClick={() => setBillingCycle("MONTHLY")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              billingCycle === "MONTHLY"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("ANNUAL")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              billingCycle === "ANNUAL"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Annual Billing (2 Months Free)
          </button>
        </div>
      </div>

      {/* Subscription Tiers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {plans.map((plan, idx) => {
          let features: string[] = [];
          try {
            features = JSON.parse(plan.features_json || "[]");
          } catch {
            features = [];
          }
          const displayPrice =
            billingCycle === "ANNUAL"
              ? Number(plan.annual_price_inr)
              : Number(plan.monthly_price_inr);
          const isFeatured = idx === 1;

          return (
            <div
              key={plan.plan_id}
              className={`rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6 ${
                isFeatured
                  ? "bg-slate-950 text-white border-2 border-brand-500 shadow-elevated"
                  : "card-surface"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-extrabold">{plan.name}</h2>
                  {isFeatured && <Badge variant="brand">Most Popular</Badge>}
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold tabular-nums">
                      {formatINR(displayPrice)}
                    </span>
                    <span className={`text-xs ${isFeatured ? "text-slate-400" : "text-slate-500"}`}>
                      /{billingCycle === "ANNUAL" ? "year" : "month"} + GST
                    </span>
                  </div>
                  <p className={`text-xs mt-1.5 ${isFeatured ? "text-slate-300" : "text-slate-500"}`}>
                    Transaction fee: <strong>{plan.txn_fee_pct}%</strong> / completed PO •
                    Verified savings fee: <strong>{plan.savings_fee_pct}%</strong>
                  </p>
                </div>

                <ul className="space-y-2.5 pt-2">
                  {features.map((feat) => (
                    <li key={feat} className="text-sm flex items-start gap-2">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isFeatured ? "text-brand-400" : "text-emerald-600"
                        }`}
                      />
                      <span className={isFeatured ? "text-slate-200" : "text-slate-700"}>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={user ? "/app/billing" : "/register"}
                className={`w-full text-center ${
                  isFeatured
                    ? "btn-primary bg-brand-500 hover:bg-brand-600"
                    : "btn-secondary"
                }`}
              >
                {user ? "Select Plan in Billing" : `Start ${plan.name} Pilot`}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Add-on Revenue Streams: Supplier Intelligence & Neutrality */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-surface p-6 space-y-3">
          <div className="flex items-center gap-2 text-brand-700 font-bold text-sm">
            <FileBarChart2 className="w-5 h-5" /> Supplier Intelligence & Market Reports
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            On-Demand Category Reports — {formatINR(reportFee)} / report
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Receive structured category pricing benchmarks, supplier reliability scores, and
            sourcing intelligence compiled from verified platform transactions for any industrial
            category and Indian state.
          </p>
        </div>

        <div className="card-surface p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
            <Scale className="w-5 h-5" /> Ranking Neutrality & Savings Verification
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            Zero Pay-to-Win Supplier Bias
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Supplier participation never overrides technical compliance, landed cost, or reliability
            rankings. Any future sponsored placement is explicitly labelled. Savings fees apply only
            to deterministically verified deltas (`Baseline - Approved PO Landed Cost`).
          </p>
        </div>
      </div>

      {/* Interactive Deterministic Scenario Estimator */}
      <div className="card-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
              <Calculator className="w-5 h-5 text-brand-600" /> Interactive Procurement Cost &
              Scenario Calculator
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Illustrative deterministic calculation based on your entered assumptions—not a
              guarantee of financial outcome.
            </p>
          </div>
          <ShareButtons
            title="PIaaS Transparent Pricing & Procurement Scenario Calculator"
            whatsappNumber={publicConfig.settings.whatsapp_number}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Monthly Procurement Spend</span>
                <span className="font-mono text-brand-700">{formatINR(monthlySpendInr)}</span>
              </div>
              <input
                type="range"
                min={200000}
                max={10000000}
                step={100000}
                value={monthlySpendInr}
                onChange={(e) => setMonthlySpendInr(Number(e.target.value))}
                className="w-full accent-brand-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Monthly RFQs Processed</span>
                <span className="font-mono text-brand-700">{rfqsPerMonth} RFQs</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={rfqsPerMonth}
                onChange={(e) => setRfqsPerMonth(Number(e.target.value))}
                className="w-full accent-brand-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Target Verified Price Reduction Assumption</span>
                <span className="font-mono text-brand-700">{assumedSavingsPct}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={assumedSavingsPct}
                onChange={(e) => setAssumedSavingsPct(Number(e.target.value))}
                className="w-full accent-brand-600"
              />
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Recommended Tier</span>
              <span className="font-bold text-slate-900">{roiCalculation.planName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Subscription + Txn + Savings Fees</span>
              <span className="font-mono font-semibold text-slate-900">
                {formatINR(roiCalculation.totalPlatformCost)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Illustrative Gross Procurement Savings</span>
              <span className="font-mono font-semibold text-emerald-700">
                {formatINR(roiCalculation.grossSavings)}
              </span>
            </div>
            <div className="border-t border-slate-200 pt-3 flex justify-between text-base">
              <span className="font-bold text-slate-900">Projected Net Monthly Value</span>
              <span
                className={`font-mono font-extrabold ${
                  roiCalculation.netBenefit >= 0 ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {formatINR(roiCalculation.netBenefit)}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Plus approx. <strong>{roiCalculation.estimatedAdminHoursSaved} hours/month</strong> of
              manual RFQ chasing saved at ~3.5 hrs/RFQ.
            </p>
          </div>
        </div>
      </div>

      {/* Pricing FAQs */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Billing & Commercial FAQs</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FAQS_LIST.slice(0, 4).map((f) => (
            <div key={f.q} className="card-surface p-5">
              <h3 className="text-sm font-bold text-slate-900">{f.q}</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600">{f.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
