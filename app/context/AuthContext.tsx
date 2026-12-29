import React, { createContext, useContext, useState } from 'react';
import { setStoredToken, superAdminApi } from '../../src/api/superAdminApi';
import type { AdminRole, AdminUser } from '../../src/types/superAdmin';

export type AdminPermission =
  | 'view_overview'
  | 'approve_payments'
  | 'manage_tenants'
  | 'extend_trial'
  | 'override_plan'
  | 'suspend_tenant'
  | 'impersonate_readonly'
  | 'manage_plans'
  | 'manage_ai'
  | 'manage_growth'
  | 'manage_support'
  | 'manage_security';

const ROLE_PERMISSIONS: Record<AdminRole, Set<AdminPermission>> = {
  Owner: new Set([
    'view_overview',
    'approve_payments',
    'manage_tenants',
    'extend_trial',
    'override_plan',
    'suspend_tenant',
    'impersonate_readonly',
    'manage_plans',
    'manage_ai',
    'manage_growth',
    'manage_support',
    'manage_security',
  ]),
  FinanceOps: new Set([
    'view_overview',
    'approve_payments',
    'manage_tenants',
    'override_plan',
  ]),
  SupportOnboarding: new Set([
    'view_overview',
    'manage_tenants',
    'extend_trial',
    'manage_ai',
    'manage_support',
  ]),
  Analyst: new Set(['view_overview', 'manage_growth']),
};

interface AuthContextType {
  isAuthenticated: boolean;
  user: AdminUser | null;
  loginWithCredentials: (
    email: string,
    password: string,
    demoRole?: AdminRole
  ) => Promise<{ ok: boolean; error?: string }>;
  login: (email: string, roleName?: string) => void;
  logout: () => Promise<void>;
  can: (permission: AdminPermission) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_FLAG_KEY = 'mot7km_super_auth';
const AUTH_USER_KEY = 'mot7km_super_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(AUTH_FLAG_KEY) === 'true';
  });

  const [user, setUser] = useState<AdminUser | null>(() => {
    const stored = localStorage.getItem(AUTH_USER_KEY);
    if (!stored) return null;
    try {
      return JSON.parse(stored) as AdminUser;
    } catch {
      return null;
    }
  });

  const loginWithCredentials = async (
    email: string,
    password: string,
    demoRole: AdminRole = 'Owner'
  ): Promise<{ ok: boolean; error?: string }> => {
    const live = await superAdminApi.login({ email, password });
    if (live) {
      setIsAuthenticated(true);
      setUser(live.user);
      localStorage.setItem(AUTH_FLAG_KEY, 'true');
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(live.user));
      return { ok: true };
    }

    const demoUser: AdminUser = {
      id: `adm-${demoRole.toLowerCase()}`,
      name:
        demoRole === 'Owner'
          ? 'Founder (Owner)'
          : demoRole === 'FinanceOps'
            ? 'Finance Ops'
            : demoRole === 'SupportOnboarding'
              ? 'Support & Onboarding'
              : 'Growth Analyst',
      email: email || `${demoRole.toLowerCase()}@mot7km.store`,
      role: demoRole,
      twoFactorEnabled: false,
      lastLoginAt: new Date().toISOString(),
    };

    setStoredToken(null);
    setIsAuthenticated(true);
    setUser(demoUser);
    localStorage.setItem(AUTH_FLAG_KEY, 'true');
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(demoUser));
    return { ok: true };
  };

  const login = (email: string, roleName?: string) => {
    const role: AdminRole =
      roleName === 'FinanceOps' ||
      roleName === 'SupportOnboarding' ||
      roleName === 'Analyst'
        ? roleName
        : 'Owner';
    void loginWithCredentials(email, 'demo', role);
  };

  const logout = async () => {
    await superAdminApi.logout();
    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem(AUTH_FLAG_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  };

  const can = (permission: AdminPermission): boolean => {
    const role = user?.role ?? 'Analyst';
    return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, loginWithCredentials, login, logout, can }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
