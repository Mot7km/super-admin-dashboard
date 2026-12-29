import {
  INITIAL_ADMIN_TEAM,
  INITIAL_AI_JOBS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BROADCASTS,
  INITIAL_GROWTH_FUNNEL,
  INITIAL_OVERVIEW,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_PAYMENT_REQUESTS,
  INITIAL_PLANS,
  INITIAL_PROMO_CODES,
  INITIAL_REFERRAL_LEADERS,
  INITIAL_SYSTEM_HEALTH,
  INITIAL_TENANTS,
  INITIAL_TICKETS,
} from '../data/superAdminMock';
import type {
  AdminRole,
  AdminTeamMember,
  AdminUser,
  AiImportJob,
  AiImportStatus,
  AuditLogEntry,
  BroadcastHistoryItem,
  GrowthFunnelData,
  ManualPaymentRequest,
  OverviewKpis,
  PaymentGatewayConfig,
  PaymentRequestStatus,
  PlanId,
  PromoCodeItem,
  ReferralLeaderItem,
  SubscriptionPlanConfig,
  SupportTicketItem,
  SystemHealthStatus,
  TenantDetail,
  TenantStatus,
  TenantSummary,
} from '../types/superAdmin';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'https://mot7km.runasp.net';

const TOKEN_STORAGE_KEY = 'mot7km_admin_token';

// Stateful in-memory fallback store used when backend endpoints are unreachable or not yet deployed
const demoState = {
  overview: structuredClone(INITIAL_OVERVIEW),
  paymentRequests: structuredClone(INITIAL_PAYMENT_REQUESTS),
  tenants: structuredClone(INITIAL_TENANTS),
  plans: structuredClone(INITIAL_PLANS),
  promoCodes: structuredClone(INITIAL_PROMO_CODES),
  paymentConfig: structuredClone(INITIAL_PAYMENT_CONFIG),
  aiJobs: structuredClone(INITIAL_AI_JOBS),
  funnel: structuredClone(INITIAL_GROWTH_FUNNEL),
  referrals: structuredClone(INITIAL_REFERRAL_LEADERS),
  tickets: structuredClone(INITIAL_TICKETS),
  broadcasts: structuredClone(INITIAL_BROADCASTS),
  auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
  admins: structuredClone(INITIAL_ADMIN_TEAM),
  systemHealth: structuredClone(INITIAL_SYSTEM_HEALTH),
  isDemoMode: true,
};

function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function requestBackend<T>(
  path: string,
  init?: RequestInit
): Promise<{ ok: true; data: T } | { ok: false }> {
  const token = getStoredToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    });
    if (!res.ok) return { ok: false };
    const text = await res.text();
    const parsed = text ? (JSON.parse(text) as { data?: T } | T) : ({} as T);
    const data =
      parsed && typeof parsed === 'object' && 'data' in parsed && parsed.data !== undefined
        ? (parsed.data as T)
        : (parsed as T);
    demoState.isDemoMode = false;
    return { ok: true, data };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

function appendDemoAudit(
  action: string,
  targetType: string,
  targetId: string,
  tenantId: string | null,
  note?: string,
  beforeJson?: string,
  afterJson?: string
) {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}`,
    adminUserId: 'adm-current',
    adminName: 'Super Admin',
    adminRole: 'Owner',
    action,
    targetType,
    targetId,
    tenantId,
    beforeJson: beforeJson ?? null,
    afterJson: afterJson ?? null,
    note: note ?? null,
    ipAddress: '127.0.0.1',
    createdAt: new Date().toISOString(),
  };
  demoState.auditLogs.unshift(entry);
}

export const superAdminApi = {
  isDemoMode(): boolean {
    return demoState.isDemoMode;
  },

  async login(payload: {
    email: string;
    password: string;
    totpCode?: string;
  }): Promise<{ user: AdminUser; token: string } | null> {
    const res = await requestBackend<{ token?: string; accessToken?: string; user?: AdminUser }>(
      '/api/SuperAdmin/Login',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (res.ok && (res.data.token || res.data.accessToken)) {
      const token = res.data.token || res.data.accessToken || '';
      setStoredToken(token);
      return {
        token,
        user: res.data.user ?? {
          id: 'adm-live',
          name: payload.email.split('@')[0],
          email: payload.email,
          role: 'Owner',
          twoFactorEnabled: true,
        },
      };
    }
    return null;
  },

  async logout(): Promise<void> {
    await requestBackend('/api/SuperAdmin/Logout', { method: 'POST' });
    setStoredToken(null);
  },

  async getOverview(): Promise<OverviewKpis> {
    const res = await requestBackend<OverviewKpis>('/api/SuperAdmin/overview');
    if (res.ok) return res.data;

    const pending = demoState.paymentRequests.filter((r) => r.status === 'pending_verification');
    demoState.overview.pendingPaymentsCount = pending.length;
    demoState.overview.pendingPaymentsAmountEgp = pending.reduce(
      (sum, r) => sum + r.expectedAmountEgp,
      0
    );
    demoState.overview.oldestPendingMinutes = pending.reduce(
      (max, r) => Math.max(max, r.waitingMinutes),
      0
    );
    demoState.overview.trialsExpiringIn48h = demoState.tenants.filter((t) => {
      if (t.status !== 'trialing' || !t.trialEndsAt) return false;
      const diffHours = (new Date(t.trialEndsAt).getTime() - Date.now()) / 3_600_000;
      return diffHours > 0 && diffHours <= 48;
    }).length;
    return structuredClone(demoState.overview);
  },

  async getPaymentRequests(status?: PaymentRequestStatus | 'all'): Promise<ManualPaymentRequest[]> {
    const qs = status && status !== 'all' ? `?status=${status}` : '';
    const res = await requestBackend<ManualPaymentRequest[]>(
      `/api/SuperAdmin/subscription-requests${qs}`
    );
    if (res.ok) return res.data;
    const list =
      !status || status === 'all'
        ? demoState.paymentRequests
        : demoState.paymentRequests.filter((r) => r.status === status);
    return structuredClone(list);
  },

  async approvePaymentRequest(
    id: string,
    payload: { appliedDiscountPercent: number; promoCode?: string | null; adminNote?: string }
  ): Promise<ManualPaymentRequest | null> {
    const res = await requestBackend<ManualPaymentRequest>(
      `/api/SuperAdmin/subscription-requests/${encodeURIComponent(id)}/approve`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (res.ok) return res.data;

    const req = demoState.paymentRequests.find((r) => r.id === id);
    if (!req) return null;
    req.status = 'approved';
    req.appliedDiscountPercent = payload.appliedDiscountPercent;
    req.promoCode = payload.promoCode ?? req.promoCode;
    req.adminNote = payload.adminNote ?? 'تم تأكيد التحويل وتفعيل الباقة';
    req.reviewedAt = new Date().toISOString();
    req.reviewedBy = 'Owner';

    const tenant = demoState.tenants.find((t) => t.tenantId === req.tenantId);
    if (tenant) {
      tenant.planId = req.planId;
      tenant.status = 'active';
      tenant.trialEndsAt = null;
      tenant.subscriptionEndsAt = new Date(
        Date.now() + (req.billingCycle === 'annual' ? 365 : 30) * 86_400_000
      ).toISOString();
      if (payload.appliedDiscountPercent >= 30) tenant.isFoundingMember = true;
    }

    appendDemoAudit(
      'PAYMENT_APPROVED',
      'ManualPaymentRequest',
      id,
      req.tenantId,
      req.adminNote ?? undefined,
      '{"status":"pending_verification"}',
      JSON.stringify({ status: 'approved', planId: req.planId })
    );
    return structuredClone(req);
  },

  async rejectPaymentRequest(id: string, adminNote: string): Promise<ManualPaymentRequest | null> {
    const res = await requestBackend<ManualPaymentRequest>(
      `/api/SuperAdmin/subscription-requests/${encodeURIComponent(id)}/reject`,
      { method: 'POST', body: JSON.stringify({ adminNote }) }
    );
    if (res.ok) return res.data;

    const req = demoState.paymentRequests.find((r) => r.id === id);
    if (!req) return null;
    req.status = 'rejected';
    req.adminNote = adminNote;
    req.reviewedAt = new Date().toISOString();
    req.reviewedBy = 'Owner';
    appendDemoAudit('PAYMENT_REJECTED', 'ManualPaymentRequest', id, req.tenantId, adminNote);
    return structuredClone(req);
  },

  async getTenants(params?: {
    search?: string;
    planId?: PlanId | 'all';
    status?: TenantStatus | 'all';
    filter?: 'all' | 'expiring_48h' | 'zero_products' | 'free_limit_reached';
  }): Promise<TenantSummary[]> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.planId && params.planId !== 'all') qs.set('planId', params.planId);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.filter && params.filter !== 'all') qs.set('filter', params.filter);
    const res = await requestBackend<TenantSummary[]>(`/api/SuperAdmin/tenants?${qs.toString()}`);
    if (res.ok) return res.data;

    return structuredClone(
      demoState.tenants.filter((t) => {
        if (params?.planId && params.planId !== 'all' && t.planId !== params.planId) return false;
        if (params?.status && params.status !== 'all' && t.status !== params.status) return false;
        if (params?.filter === 'expiring_48h') {
          if (t.status !== 'trialing' || !t.trialEndsAt) return false;
          const hrs = (new Date(t.trialEndsAt).getTime() - Date.now()) / 3_600_000;
          if (hrs <= 0 || hrs > 48) return false;
        }
        if (params?.filter === 'zero_products' && t.productsUsed > 0) return false;
        if (
          params?.filter === 'free_limit_reached' &&
          !(t.planId === 'free' && t.productsUsed >= 20)
        ) {
          return false;
        }
        if (params?.search?.trim()) {
          const q = params.search.trim().toLowerCase();
          const hit =
            t.businessName.toLowerCase().includes(q) ||
            t.slug.toLowerCase().includes(q) ||
            t.ownerEmail.toLowerCase().includes(q) ||
            t.ownerPhone.includes(q) ||
            t.tenantId.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
    );
  },

  async getTenantDetail(tenantId: string): Promise<TenantDetail | null> {
    const res = await requestBackend<TenantDetail>(
      `/api/SuperAdmin/tenants/${encodeURIComponent(tenantId)}`
    );
    if (res.ok) return res.data;
    const found = demoState.tenants.find((t) => t.tenantId === tenantId);
    return found ? structuredClone(found) : null;
  },

  async extendTrial(tenantId: string, days: number, reason: string): Promise<boolean> {
    const res = await requestBackend(`/api/SuperAdmin/tenants/${encodeURIComponent(tenantId)}/extend-trial`, {
      method: 'POST',
      body: JSON.stringify({ days, reason }),
    });
    if (res.ok) return true;

    const tenant = demoState.tenants.find((t) => t.tenantId === tenantId);
    if (!tenant) return false;
    const base = tenant.trialEndsAt ? new Date(tenant.trialEndsAt).getTime() : Date.now();
    tenant.status = 'trialing';
    tenant.trialEndsAt = new Date(Math.max(base, Date.now()) + days * 86_400_000).toISOString();
    appendDemoAudit('TRIAL_EXTENDED', 'Tenant', tenantId, tenantId, `+${days}d: ${reason}`);
    return true;
  },

  async overrideSubscription(
    tenantId: string,
    payload: { planId: PlanId; durationDays: number; isFoundingMember: boolean; reason: string }
  ): Promise<boolean> {
    const res = await requestBackend(
      `/api/SuperAdmin/tenants/${encodeURIComponent(tenantId)}/override-subscription`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (res.ok) return true;

    const tenant = demoState.tenants.find((t) => t.tenantId === tenantId);
    if (!tenant) return false;
    const before = JSON.stringify({ planId: tenant.planId, isFoundingMember: tenant.isFoundingMember });
    tenant.planId = payload.planId;
    tenant.status = 'active';
    tenant.isFoundingMember = payload.isFoundingMember;
    tenant.subscriptionEndsAt = new Date(Date.now() + payload.durationDays * 86_400_000).toISOString();
    appendDemoAudit(
      'PLAN_OVERRIDDEN',
      'Tenant',
      tenantId,
      tenantId,
      payload.reason,
      before,
      JSON.stringify({ planId: payload.planId, isFoundingMember: payload.isFoundingMember })
    );
    return true;
  },

  async suspendTenant(tenantId: string, isSuspended: boolean, reason: string): Promise<boolean> {
    const res = await requestBackend(
      `/api/SuperAdmin/tenants/${encodeURIComponent(tenantId)}/suspend`,
      { method: 'POST', body: JSON.stringify({ isSuspended, reason }) }
    );
    if (res.ok) return true;

    const tenant = demoState.tenants.find((t) => t.tenantId === tenantId);
    if (!tenant) return false;
    tenant.status = isSuspended ? 'suspended' : 'active';
    tenant.suspendedReason = isSuspended ? reason : null;
    appendDemoAudit(
      isSuspended ? 'TENANT_SUSPENDED' : 'TENANT_REACTIVATED',
      'Tenant',
      tenantId,
      tenantId,
      reason
    );
    return true;
  },

  async impersonateReadOnly(tenantId: string): Promise<{ token: string; expiresInMinutes: number } | null> {
    const res = await requestBackend<{ token: string; expiresInMinutes: number }>(
      `/api/SuperAdmin/tenants/${encodeURIComponent(tenantId)}/impersonate-readonly`,
      { method: 'POST' }
    );
    if (res.ok) return res.data;
    appendDemoAudit('IMPERSONATED', 'Tenant', tenantId, tenantId, 'ReadOnlySupport 15m session');
    return { token: `ro_support_${tenantId}_${Date.now()}`, expiresInMinutes: 15 };
  },

  async grantAiQuota(tenantId: string, extraImports: number, reason: string): Promise<boolean> {
    const res = await requestBackend(
      `/api/SuperAdmin/tenants/${encodeURIComponent(tenantId)}/grant-ai-quota`,
      { method: 'POST', body: JSON.stringify({ extraImports, reason }) }
    );
    if (res.ok) return true;
    const tenant = demoState.tenants.find((t) => t.tenantId === tenantId);
    if (!tenant) return false;
    tenant.aiImportsLimit += extraImports;
    appendDemoAudit('AI_QUOTA_GRANTED', 'Tenant', tenantId, tenantId, `+${extraImports}: ${reason}`);
    return true;
  },

  async getPlans(): Promise<SubscriptionPlanConfig[]> {
    const res = await requestBackend<SubscriptionPlanConfig[]>('/api/SuperAdmin/plans');
    return res.ok ? res.data : structuredClone(demoState.plans);
  },

  async updatePlan(plan: SubscriptionPlanConfig): Promise<SubscriptionPlanConfig> {
    const res = await requestBackend<SubscriptionPlanConfig>(
      `/api/SuperAdmin/plans/${encodeURIComponent(plan.planId)}`,
      { method: 'PUT', body: JSON.stringify(plan) }
    );
    if (res.ok) return res.data;
    const idx = demoState.plans.findIndex((p) => p.planId === plan.planId);
    if (idx >= 0) demoState.plans[idx] = structuredClone(plan);
    appendDemoAudit('PLAN_UPDATED', 'SubscriptionPlan', plan.planId, null, 'Updated plan limits/pricing');
    return structuredClone(plan);
  },

  async getPaymentConfig(): Promise<PaymentGatewayConfig> {
    const res = await requestBackend<PaymentGatewayConfig>('/api/SuperAdmin/payment-config');
    return res.ok ? res.data : structuredClone(demoState.paymentConfig);
  },

  async updatePaymentConfig(config: PaymentGatewayConfig): Promise<PaymentGatewayConfig> {
    const res = await requestBackend<PaymentGatewayConfig>('/api/SuperAdmin/payment-config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
    if (res.ok) return res.data;
    demoState.paymentConfig = structuredClone(config);
    appendDemoAudit('PAYMENT_CONFIG_UPDATED', 'PaymentConfig', 'global', null, `InstaPay: ${config.instaPayNumber}`);
    return structuredClone(config);
  },

  async getPromoCodes(): Promise<PromoCodeItem[]> {
    const res = await requestBackend<PromoCodeItem[]>('/api/SuperAdmin/promo-codes');
    return res.ok ? res.data : structuredClone(demoState.promoCodes);
  },

  async upsertPromoCode(promo: PromoCodeItem): Promise<PromoCodeItem> {
    const isNew = !demoState.promoCodes.some((p) => p.id === promo.id);
    const res = await requestBackend<PromoCodeItem>('/api/SuperAdmin/promo-codes', {
      method: isNew ? 'POST' : 'PUT',
      body: JSON.stringify(promo),
    });
    if (res.ok) return res.data;
    const idx = demoState.promoCodes.findIndex((p) => p.id === promo.id);
    if (idx >= 0) demoState.promoCodes[idx] = structuredClone(promo);
    else demoState.promoCodes.unshift(structuredClone(promo));
    appendDemoAudit('PROMO_SAVED', 'PromoCode', promo.code, null, `${promo.discountPercent}%`);
    return structuredClone(promo);
  },

  async getAiImports(status?: AiImportStatus | 'all'): Promise<AiImportJob[]> {
    const qs = status && status !== 'all' ? `?status=${status}` : '';
    const res = await requestBackend<AiImportJob[]>(`/api/SuperAdmin/ai-imports${qs}`);
    if (res.ok) return res.data;
    const list =
      !status || status === 'all'
        ? demoState.aiJobs
        : demoState.aiJobs.filter((j) => j.status === status);
    return structuredClone(list);
  },

  async submitWhiteGloveImport(tenantId: string, filesCount: number): Promise<AiImportJob> {
    const res = await requestBackend<AiImportJob>(
      `/api/SuperAdmin/tenants/${encodeURIComponent(tenantId)}/ai-import-on-behalf`,
      { method: 'POST', body: JSON.stringify({ filesCount }) }
    );
    if (res.ok) return res.data;
    const tenant = demoState.tenants.find((t) => t.tenantId === tenantId);
    const newJob: AiImportJob = {
      id: `job-${Date.now()}`,
      tenantId,
      businessName: tenant?.businessName || tenantId,
      status: 'ready',
      sourceImagesCount: filesCount,
      sourceImageUrls: [],
      extractedItemsCount: filesCount * 12,
      tokensUsed: filesCount * 4200,
      estimatedCostEgp: Number((filesCount * 1.45).toFixed(2)),
      createdAt: new Date().toISOString(),
    };
    demoState.aiJobs.unshift(newJob);
    appendDemoAudit('WHITE_GLOVE_AI_IMPORT', 'Tenant', tenantId, tenantId, `${filesCount} files`);
    return structuredClone(newJob);
  },

  async getGrowthFunnel(): Promise<GrowthFunnelData> {
    const res = await requestBackend<GrowthFunnelData>('/api/SuperAdmin/growth/funnel');
    return res.ok ? res.data : structuredClone(demoState.funnel);
  },

  async getReferralLeaders(): Promise<ReferralLeaderItem[]> {
    const res = await requestBackend<ReferralLeaderItem[]>('/api/SuperAdmin/growth/referrals');
    return res.ok ? res.data : structuredClone(demoState.referrals);
  },

  async grantReferralReward(tenantId: string): Promise<boolean> {
    const item = demoState.referrals.find((r) => r.tenantId === tenantId);
    if (!item) return false;
    item.rewardGrantedMonths += 1;
    await superAdminApi.overrideSubscription(tenantId, {
      planId: 'pro_brand',
      durationDays: 30,
      isFoundingMember: false,
      reason: 'Referral reward: +1 free Pro Brand month',
    });
    return true;
  },

  async getSupportTickets(): Promise<SupportTicketItem[]> {
    const res = await requestBackend<SupportTicketItem[]>('/api/SuperAdmin/support/tickets');
    return res.ok ? res.data : structuredClone(demoState.tickets);
  },

  async updateTicketStatus(id: string, status: SupportTicketItem['status']): Promise<boolean> {
    const ticket = demoState.tickets.find((t) => t.id === id);
    if (!ticket) return false;
    ticket.status = status;
    appendDemoAudit('TICKET_UPDATED', 'SupportTicket', id, ticket.tenantId, `Status -> ${status}`);
    return true;
  },

  async getBroadcasts(): Promise<BroadcastHistoryItem[]> {
    return structuredClone(demoState.broadcasts);
  },

  async sendBroadcast(payload: {
    title: string;
    body: string;
    targetSegment: BroadcastHistoryItem['targetSegment'];
  }): Promise<BroadcastHistoryItem> {
    const res = await requestBackend<BroadcastHistoryItem>(
      '/api/SuperAdmin/notifications/broadcast',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (res.ok) return res.data;
    const item: BroadcastHistoryItem = {
      id: `brd-${Date.now()}`,
      ...payload,
      recipientsCount:
        payload.targetSegment === 'all' ? 177 : payload.targetSegment === 'free' ? 85 : 22,
      sentAt: new Date().toISOString(),
      sentBy: 'Owner',
    };
    demoState.broadcasts.unshift(item);
    appendDemoAudit('BROADCAST_SENT', 'Notification', item.id, null, payload.title);
    return structuredClone(item);
  },

  async getAuditLogs(actionFilter?: string): Promise<AuditLogEntry[]> {
    const qs = actionFilter && actionFilter !== 'all' ? `?action=${encodeURIComponent(actionFilter)}` : '';
    const res = await requestBackend<AuditLogEntry[]>(`/api/SuperAdmin/audit-logs${qs}`);
    if (res.ok) return res.data;
    const list =
      !actionFilter || actionFilter === 'all'
        ? demoState.auditLogs
        : demoState.auditLogs.filter((l) => l.action === actionFilter);
    return structuredClone(list);
  },

  async getAdminTeam(): Promise<AdminTeamMember[]> {
    const res = await requestBackend<AdminTeamMember[]>('/api/SuperAdmin/admins');
    return res.ok ? res.data : structuredClone(demoState.admins);
  },

  async updateAdminRole(id: string, role: AdminRole, isActive: boolean): Promise<boolean> {
    const res = await requestBackend(`/api/SuperAdmin/admins`, {
      method: 'PUT',
      body: JSON.stringify({ id, role, isActive }),
    });
    if (res.ok) return true;
    const member = demoState.admins.find((a) => a.id === id);
    if (!member) return false;
    member.role = role;
    member.isActive = isActive;
    appendDemoAudit('ADMIN_ROLE_UPDATED', 'AdminUser', id, null, `${role} active=${isActive}`);
    return true;
  },

  async getSystemHealth(): Promise<SystemHealthStatus> {
    const res = await requestBackend<SystemHealthStatus>('/api/SuperAdmin/system-health');
    return res.ok ? res.data : structuredClone(demoState.systemHealth);
  },
};
