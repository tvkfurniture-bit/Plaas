import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, ShieldAlert, ShieldCheck, UserPlus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { PROCUREMENT_CATEGORIES, TARGET_SECTORS } from "../../config/constants";
import { Badge, useToast } from "../../components/ui/CommonUI";

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    company_name: "",
    gstin: "",
    industry: TARGET_SECTORS[0] as string,
    city: "",
    state: "",
    billing_address: "",
    referred_by: searchParams.get("ref") || ""
  });
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    PROCUREMENT_CATEGORIES[0]
  ]);
  const [loading, setLoading] = useState(false);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCategories.length === 0) {
      showToast("Please select at least one primary procurement category.", "error");
      return;
    }
    setLoading(true);
    try {
      await register({
        ...form,
        primary_categories: selectedCategories
      });
      showToast("Buyer account created. Welcome to your 14-day PIaaS pilot!", "success");
      navigate("/app/dashboard");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Registration failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="card-surface p-6 sm:p-10 space-y-6">
        <div className="space-y-2">
          <Badge variant="brand">14-Day Pilot Onboarding</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Register Your Purchasing Organization
          </h1>
          <p className="text-sm text-slate-600">
            Create your isolated tenant workspace to submit RFQs, match verified suppliers, and
            compare landed-cost quotations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Your Full Name *</label>
              <input
                className="input-field"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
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
              <label className="label-text">Password (Min 8 chars) *</label>
              <input
                type="password"
                minLength={8}
                className="input-field"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Company / Legal Name *</label>
              <input
                className="input-field"
                required
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">GSTIN (Optional, 15 chars)</label>
              <input
                className="input-field font-mono uppercase"
                placeholder="27ABCDE1234F1Z5"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <label className="label-text">Industry Sector *</label>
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
              <label className="label-text">City *</label>
              <input
                className="input-field"
                required
                placeholder="e.g., Pune"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">State *</label>
              <input
                className="input-field"
                required
                placeholder="e.g., Maharashtra"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Primary Procurement Categories *</label>
            <div className="flex flex-wrap gap-2">
              {PROCUREMENT_CATEGORIES.map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="label-text">Billing / Delivery Address</label>
              <input
                className="input-field"
                placeholder="Plot / Industrial Area / Street"
                value={form.billing_address}
                onChange={(e) => setForm({ ...form, billing_address: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Referral Code</label>
              <input
                className="input-field font-mono uppercase"
                placeholder="PI-XXXXXX"
                value={form.referred_by}
                onChange={(e) => setForm({ ...form, referred_by: e.target.value.toUpperCase() })}
              />
            </div>
          </div>

          <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
            <UserPlus className="w-4 h-4" />
            {loading ? "Creating Buyer Workspace..." : "Create Account & Start Pilot"}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Customer Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export const CustomerLoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password, "CUSTOMER");
      showToast("Signed in successfully.", "success");
      if (user.role === "OPS_ADMIN" || user.role === "SUPER_ADMIN") {
        navigate("/admin/dashboard");
      } else {
        navigate("/app/dashboard");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Login failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="card-surface p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Buyer Portal Login</h1>
          <p className="text-xs text-slate-500">
            Access your company RFQs, quotation matrices, and Purchase Orders.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Business Email</label>
            <input
              type="email"
              className="input-field"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Password</label>
            <input
              type="password"
              className="input-field"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
            <Lock className="w-4 h-4" />
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="text-center text-xs text-slate-600 space-y-2">
          <p>
            New to PIaaS?{" "}
            <Link to="/register" className="font-semibold text-brand-600 hover:underline">
              Register your company
            </Link>
          </p>
          <p>
            <Link to="/admin/login" className="text-slate-400 hover:text-slate-600">
              Operations / Admin Sign In →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export const AdminLoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password, "ADMIN");
      showToast("Administrator authenticated.", "success");
      navigate("/admin/dashboard");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Admin authentication failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="card-surface p-6 sm:p-8 space-y-6 border-slate-300">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Admin Command Centre</h1>
          <p className="text-xs text-slate-500">
            Restricted access for authorised Operations & Super Administrators.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Admin Email</label>
            <input
              type="email"
              className="input-field"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Admin Password</label>
            <input
              type="password"
              className="input-field"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary w-full bg-slate-900 hover:bg-slate-800 py-2.5" disabled={loading}>
            {loading ? "Verifying Credentials..." : "Sign In to Command Centre"}
          </button>
        </form>
      </div>
    </div>
  );
};
