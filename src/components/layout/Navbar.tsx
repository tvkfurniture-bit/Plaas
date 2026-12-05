import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  X
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const PUBLIC_LINKS = [
  { to: "/", label: "Home" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/services", label: "Services" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/faqs", label: "FAQs" }
];

const CUSTOMER_LINKS = [
  { to: "/app/dashboard", label: "Dashboard" },
  { to: "/app/rfqs/new", label: "New RFQ" },
  { to: "/app/pos", label: "Purchase Orders" },
  { to: "/app/vendors", label: "Suppliers & AVL" },
  { to: "/app/billing", label: "Billing & Plans" },
  { to: "/app/account", label: "Profile & Support" }
];

const ADMIN_LINKS = [
  { to: "/admin/dashboard", label: "Command Centre" },
  { to: "/admin/operations", label: "Operations & Billing" },
  { to: "/admin/automation", label: "Automation & Logs" }
];

export const Navbar: React.FC = () => {
  const { user, company, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? "bg-brand-50 text-brand-700 font-semibold"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link
            to={user ? (isAdmin ? "/admin/dashboard" : "/app/dashboard") : "/"}
            className="flex items-center gap-2.5 shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <div className="w-9 h-9 rounded-xl bg-brand-900 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5 text-brand-300" />
            </div>
            <div className="leading-tight">
              <span className="text-base font-extrabold tracking-tight text-slate-900 block">
                PIaaS
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 hidden sm:block">
                Procurement Intelligence
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 overflow-x-auto">
            {!user &&
              PUBLIC_LINKS.map((item) => (
                <NavLink key={item.to} to={item.to} className={navLinkClass} end={item.to === "/"}>
                  {item.label}
                </NavLink>
              ))}

            {user &&
              !isAdmin &&
              CUSTOMER_LINKS.map((item) => (
                <NavLink key={item.to} to={item.to} className={navLinkClass}>
                  {item.label}
                </NavLink>
              ))}

            {user &&
              isAdmin &&
              ADMIN_LINKS.map((item) => (
                <NavLink key={item.to} to={item.to} className={navLinkClass}>
                  {item.label}
                </NavLink>
              ))}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {!user ? (
              <>
                <Link to="/login" className="btn-secondary py-2 px-3.5 text-sm">
                  Customer Login
                </Link>
                <Link to="/register" className="btn-primary py-2 px-4 text-sm">
                  Start Free Pilot
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <div className="text-right leading-tight max-w-[180px]">
                  <p className="text-xs font-bold text-slate-900 truncate">{user.full_name}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {isAdmin ? user.role.replace("_", " ") : company?.company_name || "Buyer Account"}
                  </p>
                </div>
                {!isAdmin && (
                  <Link to="/app/rfqs/new" className="btn-primary py-2 px-3 text-xs">
                    <PlusCircle className="w-4 h-4" /> Submit RFQ
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary py-2 px-3 text-xs"
                  title="Log out"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          {user && (
            <div className="px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">{user.full_name}</p>
                <p className="text-xs text-slate-500">
                  {isAdmin ? user.role : company?.company_name || user.email}
                </p>
              </div>
              <Link
                to={isAdmin ? "/admin/dashboard" : "/app/dashboard"}
                onClick={() => setMobileOpen(false)}
                className="text-brand-600 text-xs font-semibold inline-flex items-center gap-1"
              >
                <LayoutDashboard className="w-4 h-4" /> Portal
              </Link>
            </div>
          )}

          <div className="flex flex-col gap-1">
            {(user ? (isAdmin ? ADMIN_LINKS : CUSTOMER_LINKS) : PUBLIC_LINKS).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
                end={item.to === "/"}
              >
                {item.label}
              </NavLink>
            ))}
            {user && (
              <div className="pt-2 border-t border-slate-100 mt-2">
                <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Public Pages
                </p>
                {PUBLIC_LINKS.slice(0, 4).map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={navLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
            {!user ? (
              <>
                <Link
                  to="/login"
                  className="btn-secondary w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Customer Login
                </Link>
                <Link
                  to="/register"
                  className="btn-primary w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Start Free Pilot
                </Link>
              </>
            ) : (
              <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
