import { createContext, useContext } from 'react';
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
  | 'manage_security'
  | 'manage_website_cms'
  | 'manage_blog'
  | 'manage_leads'
  | 'manage_legal'
  | 'manage_compliance';

export interface AuthContextType {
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

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
