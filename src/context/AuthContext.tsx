import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Company, PublicConfig, User } from "../types";
import { APP_META, FALLBACK_PLANS, getGasApiUrl } from "../config/constants";
import { api } from "../services/api";

const DEFAULT_PUBLIC_CONFIG: PublicConfig = {
  plans: FALLBACK_PLANS,
  settings: {
    company_legal_name: APP_META.fullName,
    support_email: "",
    whatsapp_number: "",
    upi_id: "",
    bank_details_text: "",
    gst_rate_pct: 18,
    supplier_report_fee_inr: 5000,
    social_linkedin: "",
    social_x: "",
    social_youtube: ""
  }
};

interface AuthContextValue {
  user: User | null;
  company: Company | null;
  token: string;
  isLoading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  publicConfig: PublicConfig;
  refreshPublicConfig: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  login: (email: string, password: string, scope?: "CUSTOMER" | "ADMIN") => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  setCompanyLocal: (c: Company) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string>(() => {
    try {
      return localStorage.getItem(APP_META.storageKeys.token) || "";
    } catch {
      return "";
    }
  });
  const [user, setUser] = useState<User | null>(() => readJsonStorage<User>(APP_META.storageKeys.user));
  const [company, setCompany] = useState<Company | null>(() =>
    readJsonStorage<Company>(APP_META.storageKeys.company)
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [publicConfig, setPublicConfig] = useState<PublicConfig>(DEFAULT_PUBLIC_CONFIG);

  const persistSession = useCallback((newToken: string, newUser: User | null, newCompany: Company | null) => {
    setToken(newToken);
    setUser(newUser);
    setCompany(newCompany);
    try {
      if (newToken && newUser) {
        localStorage.setItem(APP_META.storageKeys.token, newToken);
        localStorage.setItem(APP_META.storageKeys.user, JSON.stringify(newUser));
        if (newCompany) {
          localStorage.setItem(APP_META.storageKeys.company, JSON.stringify(newCompany));
        } else {
          localStorage.removeItem(APP_META.storageKeys.company);
        }
      } else {
        localStorage.removeItem(APP_META.storageKeys.token);
        localStorage.removeItem(APP_META.storageKeys.user);
        localStorage.removeItem(APP_META.storageKeys.company);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const refreshPublicConfig = useCallback(async () => {
    if (!getGasApiUrl()) return;
    try {
      const cfg = await api.getPublicConfig();
      if (cfg && Array.isArray(cfg.plans) && cfg.plans.length > 0) {
        setPublicConfig(cfg);
      }
    } catch {
      // Keep fallback config cleanly if backend unreachable
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!token || !getGasApiUrl()) return;
    try {
      const me = await api.me();
      persistSession(token, me.user, me.company);
    } catch {
      persistSession("", null, null);
    }
  }, [token, persistSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshPublicConfig();
      if (token && getGasApiUrl()) {
        try {
          const me = await api.me();
          if (active) persistSession(token, me.user, me.company);
        } catch {
          if (active) persistSession("", null, null);
        }
      }
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [token, refreshPublicConfig, persistSession]);

  const login = async (email: string, password: string, scope: "CUSTOMER" | "ADMIN" = "CUSTOMER") => {
    const res = await api.login({ email, password, scope });
    persistSession(res.token, res.user, res.company);
    return res.user;
  };

  const register = async (payload: Record<string, unknown>) => {
    const res = await api.register(payload);
    persistSession(res.token, res.user, res.company);
    return res.user;
  };

  const logout = async () => {
    try {
      if (token && getGasApiUrl()) {
        await api.logout();
      }
    } catch {
      // Clear local session regardless of network errors
    } finally {
      persistSession("", null, null);
    }
  };

  const setCompanyLocal = (c: Company) => {
    setCompany(c);
    try {
      localStorage.setItem(APP_META.storageKeys.company, JSON.stringify(c));
    } catch {
      // Ignore
    }
  };

  const isAdmin = user?.role === "OPS_ADMIN" || user?.role === "SUPER_ADMIN";
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        token,
        isLoading,
        isAdmin,
        isSuperAdmin,
        publicConfig,
        refreshPublicConfig,
        refreshProfile,
        login,
        register,
        logout,
        setCompanyLocal
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
