import { Plan } from "../types";

export const APP_META = {
  brandName: "PIaaS",
  fullName: "Procurement Intelligence As a Service",
  tagline: "AI-Powered Procurement Intelligence & Purchasing Optimisation",
  maxUploadBytes: 4 * 1024 * 1024, // 4 MB safe Apps Script limit
  storageKeys: {
    token: "piaas_auth_token",
    user: "piaas_auth_user",
    company: "piaas_auth_company",
    gasUrlOverride: "piaas_gas_api_url"
  }
};

export function getGasApiUrl(): string {
  const envUrl = import.meta.env.VITE_GAS_API_URL;
  if (envUrl && typeof envUrl === "string" && envUrl.trim()) {
    return envUrl.trim();
  }
  try {
    const saved = localStorage.getItem(APP_META.storageKeys.gasUrlOverride);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // Ignore storage access restriction
  }
  return "";
}

export function setGasApiUrlOverride(url: string): void {
  try {
    if (url.trim()) {
      localStorage.setItem(APP_META.storageKeys.gasUrlOverride, url.trim());
    } else {
      localStorage.removeItem(APP_META.storageKeys.gasUrlOverride);
    }
  } catch {
    // Ignore storage restriction
  }
}

export const PROCUREMENT_CATEGORIES = [
  "Industrial Consumables",
  "MRO Spare Parts",
  "Electrical Equipment",
  "Mechanical Components",
  "Construction Materials",
  "General Business Supplies"
] as const;

export const TARGET_SECTORS = [
  "Manufacturing & Industrial",
  "EPC & Engineering",
  "Oil & Gas Services",
  "Construction & Infrastructure",
  "Hospitality, Healthcare & Education",
  "Multi-Location Retail",
  "Distributors & Wholesalers",
  "SME Without Dedicated Procurement"
] as const;

/**
 * Powers the Dynamic Category-Adaptive Requirement Form
 */
export const CATEGORY_DYNAMIC_SPECS: Record<
  string,
  Array<{ key: string; label: string; placeholder: string }>
> = {
  "Industrial Consumables": [
    { key: "grade", label: "Chemical / Material Grade", placeholder: "e.g., ISO VG 46 / Industrial Grade" },
    { key: "packaging", label: "Packaging Size", placeholder: "e.g., 210L Drum / 25Kg Bag" },
    { key: "msds", label: "MSDS / Test Cert Required?", placeholder: "e.g., Yes, COA + MSDS mandatory" }
  ],
  "MRO Spare Parts": [
    { key: "oem_part", label: "OEM Make & Part Number", placeholder: "e.g., SKF 6205-2RS1 or equivalent" },
    { key: "dimensions", label: "Critical Dimensions / Tolerance", placeholder: "e.g., ID 25mm x OD 52mm x W 15mm" },
    { key: "interchange", label: "Equivalent Make Allowed?", placeholder: "e.g., OEM Only / Approved Equivalent" }
  ],
  "Electrical Equipment": [
    { key: "rating", label: "Voltage / Power / Current Rating", placeholder: "e.g., 415V, 3-Phase, 50Hz, 15 kW" },
    { key: "protection", label: "IP Rating & Insulation Class", placeholder: "e.g., IP55, Class F" },
    { key: "standard", label: "IS / IEC Standard", placeholder: "e.g., IS/IEC 60034-1" }
  ],
  "Mechanical Components": [
    { key: "material", label: "Metallurgy / Material Spec", placeholder: "e.g., SS 316L / EN24 / ASTM A105" },
    { key: "pressure", label: "Pressure / Load Rating", placeholder: "e.g., Class 300 / PN40" },
    { key: "finish", label: "Surface Finish / Coating", placeholder: "e.g., Hot-Dip Galvanized 80 micron" }
  ],
  "Construction Materials": [
    { key: "grade_std", label: "Strength Grade & IS Code", placeholder: "e.g., Fe 550D IS 1786 / OPC 53" },
    { key: "test_cert", label: "Lab / Batch Test Certificate", placeholder: "e.g., NABL Lab MTC with each lot" },
    { key: "unloading", label: "Site Delivery & Unloading", placeholder: "e.g., Tail-lift truck / Site crane" }
  ],
  "General Business Supplies": [
    { key: "brand_pref", label: "Preferred Brand / Quality Tier", placeholder: "e.g., Commercial Heavy-Duty" },
    { key: "warranty", label: "Minimum Warranty / Replacement", placeholder: "e.g., 12 Months Onsite" },
    { key: "schedule", label: "Delivery Schedule", placeholder: "e.g., Single lot or monthly staggered" }
  ]
};

export const FALLBACK_PLANS: Plan[] = [
  {
    plan_id: "PLAN_STARTER",
    name: "Starter",
    monthly_price_inr: 7500,
    annual_price_inr: 75000,
    rfq_limit_monthly: 15,
    txn_fee_pct: 1.5,
    savings_fee_pct: 10,
    features_json: JSON.stringify([
      "Up to 15 structured RFQs/month",
      "AI Requirement Intelligence & Gap Detection",
      "Verified Supplier Matching",
      "Side-by-Side Landed Cost Matrix",
      "Email & Web RFQ Intake"
    ]),
    is_active: true
  },
  {
    plan_id: "PLAN_PRO",
    name: "Professional",
    monthly_price_inr: 20000,
    annual_price_inr: 200000,
    rfq_limit_monthly: 60,
    txn_fee_pct: 1.0,
    savings_fee_pct: 8,
    features_json: JSON.stringify([
      "Up to 60 structured RFQs/month",
      "Automated RFQ Dispatch & T+48h Follow-Ups",
      "PDF/Excel/Email Quotation Parsing",
      "Price Benchmarking & Negotiation Briefs",
      "PO Generation & Delivery SLA Alerts"
    ]),
    is_active: true
  },
  {
    plan_id: "PLAN_ENTERPRISE",
    name: "Enterprise",
    monthly_price_inr: 50000,
    annual_price_inr: 500000,
    rfq_limit_monthly: 9999,
    txn_fee_pct: 0.5,
    savings_fee_pct: 6,
    features_json: JSON.stringify([
      "Unlimited / High-Volume RFQs",
      "Dedicated Approved Vendor List (AVL) Governance",
      "Custom Supplier Intelligence Reports",
      "Priority Operations Support & SLA Tracking",
      "Multi-Location Delivery Monitoring"
    ]),
    is_active: true
  }
];

export interface ServiceModuleDetail {
  slug: string;
  title: string;
  shortDesc: string;
  agentGroup: string;
  inputs: string[];
  outputs: string[];
  benefits: string[];
  suitability: string;
}

export const SERVICE_MODULES: ServiceModuleDetail[] = [
  {
    slug: "requirement-intelligence",
    title: "Requirement Intelligence & Standardised RFQ Drafting",
    shortDesc:
      "Converts informal purchase notes, emails, or WhatsApp texts into structured line-item RFQs while detecting missing technical parameters.",
    agentGroup: "Requirement Intelligence Agent",
    inputs: ["Plain-text requirement", "Category specs", "Attachments (PDF/Drawings)", "Target budget & city"],
    outputs: ["Structured RFQ line items", "Missing specification alerts", "Inconsistency flags", "Standardised RFQ PDF/email"],
    benefits: [
      "Eliminates back-and-forth clarifications with suppliers",
      "Prevents wrong-spec deliveries caused by incomplete descriptions",
      "Reduces RFQ preparation time from hours to minutes"
    ],
    suitability: "Ideal for plant engineers, site supervisors, and SMEs without procurement specialists."
  },
  {
    slug: "supplier-discovery-and-dispatch",
    title: "Supplier Discovery, Verification & Automated RFQ Dispatch",
    shortDesc:
      "Matches requirements against verified suppliers and your Approved Vendor List, dispatches enquiries automatically, and runs T+48h follow-ups.",
    agentGroup: "Discovery, Verification & Distribution Agents",
    inputs: ["Approved RFQ", "Category & delivery city", "Buyer AVL preferences"],
    outputs: ["Ranked neutral supplier shortlist", "Tracked RFQ emails", "Calendar deadlines", "Automated non-responder follow-ups"],
    benefits: [
      "Strict ranking neutrality—sponsored listings never override merit",
      "Automated follow-ups improve supplier response rates",
      "Supports private Buyer Approved Vendor Lists (AVL)"
    ],
    suitability: "Built for EPC contractors, manufacturing plants, and multi-site operations."
  },
  {
    slug: "quotation-and-compliance-intelligence",
    title: "Quotation Intelligence, Compliance & Landed-Cost Matrix",
    shortDesc:
      "Extracts supplier quotations from Excel, CSV, PDF, or email into a side-by-side matrix comparing specs, GST, freight, warranty, and total landed cost.",
    agentGroup: "Quotation, Compliance & Commercial Agents",
    inputs: ["Excel/CSV spreadsheets", "PDF quotations", "Email quote text"],
    outputs: ["Normalised line-item comparison", "Technical deviation flags", "Deterministic GST & landed cost", "Dynamic weighted value score"],
    benefits: [
      "Exposes hidden packing, freight, and tax differences",
      "Flags non-compliant offers before commercial selection",
      "Interactive priority sliders adapt rankings to urgency vs. cost"
    ],
    suitability: "Essential for high-SKU MRO, electrical, and construction tenders."
  },
  {
    slug: "benchmarking-and-negotiation",
    title: "Price Benchmarking & Negotiation Intelligence",
    shortDesc:
      "Benchmarks quoted unit rates against historical transactions and generates supplier-specific counteroffer briefs for buyer sign-off.",
    agentGroup: "Price Benchmarking & Negotiation Agents",
    inputs: ["Submitted quotations", "Historical item benchmarks", "Competing offers"],
    outputs: ["Variance % analysis", "Target counteroffer figures", "Negotiation talking points", "Projected savings simulation"],
    benefits: [
      "Quantifies savings opportunities prior to PO award",
      "Equips buyers with data-backed negotiation levers",
      "Every counteroffer remains under explicit buyer control"
    ],
    suitability: "Designed for cost-focused purchasing managers and CFOs."
  },
  {
    slug: "po-and-supplier-performance",
    title: "Purchase Order Governance & Supplier Performance Tracking",
    shortDesc:
      "Issues buyer-approved PO PDFs, monitors delivery SLAs with automated alerts, and continuously updates supplier reliability scorecards.",
    agentGroup: "PO Management & Supplier Performance Agents",
    inputs: ["Buyer-approved winning quote", "Delivery instructions", "Goods receipt feedback"],
    outputs: ["PO PDF in Google Drive", "Supplier email dispatch", "Delivery SLA alerts", "Updated supplier reliability score"],
    benefits: [
      "Strict human approval gate prevents unauthorised commitments",
      "Complete audit trail from requirement to delivery rating",
      "Verified savings recorded deterministically per PO"
    ],
    suitability: "Critical for audit compliance across industrial and institutional buyers."
  },
  {
    slug: "supplier-intelligence-reports",
    title: "Supplier Intelligence & Category Market Reports",
    shortDesc:
      "On-demand category pricing benchmarks, supplier reliability distributions, and regional sourcing intelligence compiled from verified platform data.",
    agentGroup: "Supplier Performance & Market Analytics",
    inputs: ["Target procurement category", "Target Indian region/state"],
    outputs: ["Structured metrics digest", "Verified savings & reliability benchmarks", "Actionable sourcing recommendations"],
    benefits: [
      "Grounded strictly in verified transaction metrics",
      "Supports annual budgeting and vendor consolidation",
      "Transparent per-report pricing with GST invoicing"
    ],
    suitability: "Valuable for strategic sourcing heads, EPC estimators, and procurement consultants."
  }
];

export const FAQS_LIST = [
  {
    q: "Does PIaaS issue Purchase Orders or commit funds automatically without our approval?",
    a: "No. Financial commitments, supplier appointments, counteroffer communications, and Purchase Order issuance strictly require explicit authorised buyer approval inside the platform."
  },
  {
    q: "How are supplier rankings determined? Can suppliers pay to rank #1?",
    a: "Supplier rankings are strictly neutral and calculated deterministically from specification match, verification status, delivery location, landed cost, lead time, and historical reliability. Any future sponsored placement is clearly labelled and never alters merit-based ranking."
  },
  {
    q: "Which quotation formats can the platform process?",
    a: "You can parse Excel (.xlsx/.xls) and CSV quotation sheets directly in your browser, paste email quotation text, or submit PDF quotations (up to 4 MB) for AI-assisted extraction and human verification."
  },
  {
    q: "How does pricing work for Subscriptions vs. Transaction & Savings fees?",
    a: "Plans include a predictable monthly or annual subscription based on RFQ volume, plus transparent transaction or verified-savings percentages only on completed POs. Verified Savings are calculated deterministically as Baseline Cost minus Final Approved Landed Cost."
  },
  {
    q: "Where is our procurement data stored and who can access it?",
    a: "Data is stored in isolated company-scoped records inside your dedicated Google Sheets database and Google Drive folders. Backend role-based access control strictly blocks cross-company access."
  }
];

export function formatINR(amount: number | string | undefined | null): string {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(num);
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  const encoded = encodeURIComponent(text);
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
