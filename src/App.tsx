import React, { useEffect } from "react";
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PageLoader, ToastProvider } from "./components/ui/CommonUI";
import { Navbar } from "./components/layout/Navbar";
import { Footer } from "./components/layout/Footer";

import { HomePage } from "./pages/public/HomePage";
import { ServiceDetailPage, ServicesPage } from "./pages/public/ServicesPage";
import { PricingPage } from "./pages/public/PricingPage";
import {
  AboutPage,
  ContactPage,
  FaqPage,
  HowItWorksPage,
  PrivacyPage,
  TermsPage
} from "./pages/public/InfoPages";
import { AdminLoginPage, CustomerLoginPage, RegisterPage } from "./pages/auth/AuthPages";
import { CustomerDashboard } from "./pages/customer/CustomerDashboard";
import {
  NewRfqPage,
  PurchaseOrdersPage,
  RfqWorkspacePage
} from "./pages/customer/ProcurementWorkspace";
import {
  AccountSupportPage,
  BillingPage,
  VendorsAndReportsPage
} from "./pages/customer/CustomerAccountPages";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminOperations } from "./pages/admin/AdminOperations";
import { AdminAutomationAndSettings } from "./pages/admin/AdminAutomationAndSettings";

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <PageLoader label="Verifying session..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAdmin, isLoading } = useAuth();
  if (isLoading) return <PageLoader label="Verifying administrator session..." />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) return <Navigate to="/app/dashboard" replace />;
  return <>{children}</>;
};

const NotFoundPage: React.FC = () => (
  <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
    <h1 className="text-4xl font-extrabold text-slate-900">404</h1>
    <p className="text-sm text-slate-600">The requested procurement page could not be found.</p>
    <Link to="/" className="btn-primary inline-flex">
      Return Home
    </Link>
  </div>
);

const AppRoutes: React.FC = () => (
  <div className="min-h-screen flex flex-col">
    <Navbar />
    <main className="flex-1">
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<HomePage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/:slug" element={<ServiceDetailPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faqs" element={<FaqPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        {/* Auth */}
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<CustomerLoginPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Customer Portal (Protected) */}
        <Route
          path="/app/dashboard"
          element={
            <RequireAuth>
              <CustomerDashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/app/rfqs/new"
          element={
            <RequireAuth>
              <NewRfqPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/rfqs/:rfqId"
          element={
            <RequireAuth>
              <RfqWorkspacePage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/pos"
          element={
            <RequireAuth>
              <PurchaseOrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/vendors"
          element={
            <RequireAuth>
              <VendorsAndReportsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/billing"
          element={
            <RequireAuth>
              <BillingPage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/account"
          element={
            <RequireAuth>
              <AccountSupportPage />
            </RequireAuth>
          }
        />

        {/* Admin Command Centre (Protected Admin Only) */}
        <Route
          path="/admin/dashboard"
          element={
            <RequireAdmin>
              <AdminDashboard />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/operations"
          element={
            <RequireAdmin>
              <AdminOperations />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/automation"
          element={
            <RequireAdmin>
              <AdminAutomationAndSettings />
            </RequireAdmin>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
    <Footer />
  </div>
);

export const App: React.FC = () => {
  return (
    <HashRouter>
      <ScrollToTop />
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </HashRouter>
  );
};

export default App;
