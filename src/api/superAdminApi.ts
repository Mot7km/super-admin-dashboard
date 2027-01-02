import {
  INITIAL_ABOUT_PILLARS,
  INITIAL_ABOUT_TIMELINE,
  INITIAL_ADMIN_TEAM,
  INITIAL_AI_JOBS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BLOG_ARTICLES,
  INITIAL_BROADCASTS,
  INITIAL_COHORT_CAMPAIGN,
  INITIAL_CUSTOM_OFFERS,
  INITIAL_DELETION_REQUESTS,
  INITIAL_DEMO_TEMPLATES,
  INITIAL_FAQS,
  INITIAL_GROWTH_FUNNEL,
  INITIAL_LEGAL_DOCS,
  INITIAL_MEDIA_ASSETS,
  INITIAL_MONTHLY_COSTS,
  INITIAL_OVERVIEW,
  INITIAL_PARTNER_REFERRALS,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_PAYMENT_REQUESTS,
  INITIAL_PLANS,
  INITIAL_PRICING_MATRIX,
  INITIAL_PRODUCT_FEATURES,
  INITIAL_PROMO_CODES,
  INITIAL_REFERRAL_LEADERS,
  INITIAL_ROADMAP_MODULES,
  INITIAL_ROADMAP_WAITLIST,
  INITIAL_ROI_SETTINGS,
  INITIAL_SEO_OVERRIDES,
  INITIAL_SIMULATOR_PRESETS,
  INITIAL_SOCIAL_CHANNELS,
  INITIAL_SOCIAL_POSTS,
  INITIAL_SYSTEM_HEALTH,
  INITIAL_SYSTEM_LOGS,
  INITIAL_TEAM_MEMBERS,
  INITIAL_TENANTS,
  INITIAL_TICKETS,
  INITIAL_URL_REDIRECTS,
  INITIAL_WEBSITE_BRAND,
  INITIAL_WEBSITE_LEADS,
} from '../data/superAdminMock';
import type {
  AboutPillarItem,
  AboutTimelineItem,
  AdminRole,
  AdminTeamMember,
  AdminUser,
  AiImportJob,
  AiImportStatus,
  AuditLogEntry,
  BlogArticle,
  BroadcastHistoryItem,
  CohortCampaign,
  CustomOfferItem,
  DeletionChecklist,
  DeletionRequestItem,
  DeletionStatus,
  DemoSimulatorPresets,
  DemoTemplate,
  FaqItem,
  GrowthFunnelData,
  LegalDocumentVersion,
  ManualPaymentRequest,
  MediaAssetItem,
  MonthlyCostsSummary,
  MonthlyExpenseItem,
  OverviewKpis,
  PartnerReferralCode,
  PaymentGatewayConfig,
  PaymentRequestStatus,
  PlanId,
  PricingMatrixRow,
  ProductFeatureItem,
  PromoCodeItem,
  ReferralLeaderItem,
  RevalidatePayload,
  RevalidateResult,
  RoadmapOsModule,
  RoadmapWaitlistEntry,
  RoiCalculatorSettings,
  SeoOverrideItem,
  SocialChannelConfig,
  SocialPlatform,
  SocialPostItem,
  SubscriptionPlanConfig,
  SupportTicketItem,
  SystemHealthStatus,
  SystemLogEntry,
  TeamMemberItem,
  TenantDetail,
  TenantStatus,
  TenantSummary,
  UrlRedirect,
  WebsiteBrandSettings,
  WebsiteLead,
  WebsiteLeadStage,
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
  customOffers: structuredClone(INITIAL_CUSTOM_OFFERS),
  paymentConfig: structuredClone(INITIAL_PAYMENT_CONFIG),
  aiJobs: structuredClone(INITIAL_AI_JOBS),
  funnel: structuredClone(INITIAL_GROWTH_FUNNEL),
  referrals: structuredClone(INITIAL_REFERRAL_LEADERS),
  tickets: structuredClone(INITIAL_TICKETS),
  broadcasts: structuredClone(INITIAL_BROADCASTS),
  auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
  admins: structuredClone(INITIAL_ADMIN_TEAM),
  systemHealth: structuredClone(INITIAL_SYSTEM_HEALTH),
  websiteBrand: structuredClone(INITIAL_WEBSITE_BRAND),
  cohortCampaign: structuredClone(INITIAL_COHORT_CAMPAIGN),
  pricingMatrix: structuredClone(INITIAL_PRICING_MATRIX),
  roiSettings: structuredClone(INITIAL_ROI_SETTINGS),
  blogArticles: structuredClone(INITIAL_BLOG_ARTICLES),
  urlRedirects: structuredClone(INITIAL_URL_REDIRECTS),
  websiteLeads: structuredClone(INITIAL_WEBSITE_LEADS),
  demoTemplates: structuredClone(INITIAL_DEMO_TEMPLATES),
  simulatorPresets: structuredClone(INITIAL_SIMULATOR_PRESETS),
  productFeatures: structuredClone(INITIAL_PRODUCT_FEATURES),
  roadmapModules: structuredClone(INITIAL_ROADMAP_MODULES),
  roadmapWaitlist: structuredClone(INITIAL_ROADMAP_WAITLIST),
  faqs: structuredClone(INITIAL_FAQS),
  aboutTimeline: structuredClone(INITIAL_ABOUT_TIMELINE),
  aboutPillars: structuredClone(INITIAL_ABOUT_PILLARS),
  teamMembers: structuredClone(INITIAL_TEAM_MEMBERS),
  legalDocs: structuredClone(INITIAL_LEGAL_DOCS),
  partnerReferrals: structuredClone(INITIAL_PARTNER_REFERRALS),
  deletionRequests: structuredClone(INITIAL_DELETION_REQUESTS),
  seoOverrides: structuredClone(INITIAL_SEO_OVERRIDES),
  mediaAssets: structuredClone(INITIAL_MEDIA_ASSETS),
  monthlyCosts: structuredClone(INITIAL_MONTHLY_COSTS),
  systemLogs: structuredClone(INITIAL_SYSTEM_LOGS),
  socialChannels: structuredClone(INITIAL_SOCIAL_CHANNELS),
  socialPosts: structuredClone(INITIAL_SOCIAL_POSTS),
  lastRevalidation: null as RevalidateResult | null,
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

    const isFoundingApproval =
      payload.appliedDiscountPercent >= 30 ||
      payload.promoCode === 'FOUNDING30' ||
      req.isFoundingMemberEligible;
    if (isFoundingApproval && demoState.cohortCampaign.claimedSpots < demoState.cohortCampaign.maxSpots) {
      demoState.cohortCampaign.claimedSpots += 1;
      demoState.cohortCampaign.updatedAt = new Date().toISOString();
      if (demoState.cohortCampaign.claimedSpots >= demoState.cohortCampaign.maxSpots) {
        demoState.cohortCampaign.isActive = false;
      }
      appendDemoAudit(
        'COHORT_SPOT_CLAIMED',
        'CohortCampaign',
        demoState.cohortCampaign.code,
        req.tenantId,
        `Spot ${demoState.cohortCampaign.claimedSpots}/${demoState.cohortCampaign.maxSpots} claimed via InstaPay ${req.requestCode}`
      );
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

  async getCustomOffers(): Promise<CustomOfferItem[]> {
    const res = await requestBackend<CustomOfferItem[]>('/api/SuperAdmin/custom-offers');
    return res.ok ? res.data : structuredClone(demoState.customOffers);
  },

  async upsertCustomOffer(offer: CustomOfferItem): Promise<CustomOfferItem> {
    const isNew = !demoState.customOffers.some((o) => o.id === offer.id);
    const res = await requestBackend<CustomOfferItem>('/api/SuperAdmin/custom-offers', {
      method: isNew ? 'POST' : 'PUT',
      body: JSON.stringify(offer),
    });
    if (res.ok) return res.data;
    const idx = demoState.customOffers.findIndex((o) => o.id === offer.id);
    if (idx >= 0) demoState.customOffers[idx] = structuredClone(offer);
    else demoState.customOffers.unshift(structuredClone(offer));
    appendDemoAudit(
      'CUSTOM_OFFER_SAVED',
      'CustomOffer',
      offer.id,
      null,
      `${offer.titleEn} (${offer.targetScope === 'all_tenants' ? 'All' : `${offer.targetTenantIds.length} tenants`})`
    );
    return structuredClone(offer);
  },

  async deleteCustomOffer(id: string): Promise<string> {
    const res = await requestBackend<boolean>(`/api/SuperAdmin/custom-offers/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      demoState.customOffers = demoState.customOffers.filter((o) => o.id !== id);
      appendDemoAudit('CUSTOM_OFFER_DELETED', 'CustomOffer', id, null, 'Deleted');
    }
    return id;
  },

  async getSocialMediaData(): Promise<{
    channels: SocialChannelConfig[];
    posts: SocialPostItem[];
  }> {
    const res = await requestBackend<{
      channels: SocialChannelConfig[];
      posts: SocialPostItem[];
    }>('/api/SuperAdmin/social');
    return res.ok
      ? res.data
      : {
          channels: structuredClone(demoState.socialChannels),
          posts: structuredClone(demoState.socialPosts),
        };
  },

  async upsertSocialPost(post: SocialPostItem): Promise<SocialPostItem> {
    const isNew = !demoState.socialPosts.some((p) => p.id === post.id);
    const res = await requestBackend<SocialPostItem>('/api/SuperAdmin/social/posts', {
      method: isNew ? 'POST' : 'PUT',
      body: JSON.stringify(post),
    });
    if (res.ok) return res.data;
    const idx = demoState.socialPosts.findIndex((p) => p.id === post.id);
    if (idx >= 0) demoState.socialPosts[idx] = structuredClone(post);
    else demoState.socialPosts.unshift(structuredClone(post));
    appendDemoAudit(
      'SOCIAL_POST_SAVED',
      'SocialPost',
      post.id,
      null,
      `${post.title} (${post.platforms.join(', ')}) [${post.status}]`
    );
    return structuredClone(post);
  },

  async publishSocialPostNow(id: string): Promise<SocialPostItem | null> {
    const res = await requestBackend<SocialPostItem>(
      `/api/SuperAdmin/social/posts/${id}/publish`,
      { method: 'POST' }
    );
    if (res.ok) return res.data;
    const post = demoState.socialPosts.find((p) => p.id === id);
    if (!post) return null;
    post.status = 'published';
    post.publishedAt = new Date().toISOString();
    appendDemoAudit(
      'SOCIAL_POST_PUBLISHED',
      'SocialPost',
      id,
      null,
      `Published to ${post.platforms.join(', ')}`
    );
    return structuredClone(post);
  },

  async deleteSocialPost(id: string): Promise<string> {
    const res = await requestBackend<boolean>(`/api/SuperAdmin/social/posts/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      demoState.socialPosts = demoState.socialPosts.filter((p) => p.id !== id);
      appendDemoAudit('SOCIAL_POST_DELETED', 'SocialPost', id, null, 'Deleted');
    }
    return id;
  },

  async toggleSocialChannel(
    platform: SocialPlatform,
    isConnected: boolean
  ): Promise<SocialChannelConfig | null> {
    const res = await requestBackend<SocialChannelConfig>(
      `/api/SuperAdmin/social/channels/${platform}`,
      {
        method: 'PUT',
        body: JSON.stringify({ isConnected }),
      }
    );
    if (res.ok) return res.data;
    const ch = demoState.socialChannels.find((c) => c.platform === platform);
    if (!ch) return null;
    ch.isConnected = isConnected;
    ch.lastSyncedAt = new Date().toISOString();
    appendDemoAudit(
      'SOCIAL_CHANNEL_TOGGLED',
      'SocialChannel',
      platform,
      null,
      `Connected: ${isConnected}`
    );
    return structuredClone(ch);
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

  async getSystemLogs(): Promise<SystemLogEntry[]> {
    const res = await requestBackend<SystemLogEntry[]>('/api/SuperAdmin/system-logs');
    return res.ok ? res.data : structuredClone(demoState.systemLogs);
  },

  async getMonthlyCosts(): Promise<MonthlyCostsSummary> {
    const res = await requestBackend<MonthlyCostsSummary>('/api/SuperAdmin/monthly-costs');
    return res.ok ? res.data : structuredClone(demoState.monthlyCosts);
  },

  async upsertExpenseItem(item: MonthlyExpenseItem): Promise<MonthlyCostsSummary> {
    const res = await requestBackend<MonthlyCostsSummary>('/api/SuperAdmin/monthly-costs/items', {
      method: 'PUT',
      body: JSON.stringify(item),
    });
    if (res.ok) return res.data;

    const existingIdx = demoState.monthlyCosts.items.findIndex((i) => i.id === item.id);
    const updatedItem: MonthlyExpenseItem = {
      ...item,
      id: item.id || `exp-${Date.now()}`,
      lastUpdatedAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      demoState.monthlyCosts.items[existingIdx] = updatedItem;
    } else {
      demoState.monthlyCosts.items.unshift(updatedItem);
    }
    demoState.monthlyCosts.totalEgp = Number(
      demoState.monthlyCosts.items.reduce((s, i) => s + i.monthlyCostEgp, 0).toFixed(2)
    );
    demoState.monthlyCosts.totalUsd = Number(
      demoState.monthlyCosts.items.reduce((s, i) => s + i.monthlyCostUsd, 0).toFixed(2)
    );
    demoState.monthlyCosts.aiCostEgp = Number(
      demoState.monthlyCosts.items
        .filter((i) => i.category === 'ai')
        .reduce((s, i) => s + i.monthlyCostEgp, 0)
        .toFixed(2)
    );
    appendDemoAudit('EXPENSE_UPSERTED', 'MonthlyExpense', updatedItem.id, null, `${updatedItem.nameEn} (${updatedItem.monthlyCostEgp} EGP)`);
    return structuredClone(demoState.monthlyCosts);
  },

  async deleteExpenseItem(id: string): Promise<MonthlyCostsSummary> {
    const res = await requestBackend<MonthlyCostsSummary>(`/api/SuperAdmin/monthly-costs/items/${id}`, {
      method: 'DELETE',
    });
    if (res.ok) return res.data;

    demoState.monthlyCosts.items = demoState.monthlyCosts.items.filter((i) => i.id !== id);
    demoState.monthlyCosts.totalEgp = Number(
      demoState.monthlyCosts.items.reduce((s, i) => s + i.monthlyCostEgp, 0).toFixed(2)
    );
    demoState.monthlyCosts.totalUsd = Number(
      demoState.monthlyCosts.items.reduce((s, i) => s + i.monthlyCostUsd, 0).toFixed(2)
    );
    demoState.monthlyCosts.aiCostEgp = Number(
      demoState.monthlyCosts.items
        .filter((i) => i.category === 'ai')
        .reduce((s, i) => s + i.monthlyCostEgp, 0)
        .toFixed(2)
    );
    appendDemoAudit('EXPENSE_DELETED', 'MonthlyExpense', id, null, 'Expense removed');
    return structuredClone(demoState.monthlyCosts);
  },

  // ============================================================================
  // Website CMS & Ops Custom APIs (with resilient demo fallback)
  // ============================================================================

  async getWebsiteSettings(): Promise<WebsiteBrandSettings> {
    const res = await requestBackend<WebsiteBrandSettings>('/api/SuperAdmin/website/settings');
    return res.ok ? res.data : structuredClone(demoState.websiteBrand);
  },

  async saveWebsiteSettings(settings: WebsiteBrandSettings): Promise<WebsiteBrandSettings> {
    const payload: WebsiteBrandSettings = {
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    const res = await requestBackend<WebsiteBrandSettings>('/api/SuperAdmin/website/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res.ok) return res.data;

    const prevJson = JSON.stringify({
      whatsappNumber: demoState.websiteBrand.whatsappNumber,
      instaPayNumber: demoState.websiteBrand.instaPayNumber,
      supportEmail: demoState.websiteBrand.supportEmail,
    });
    demoState.websiteBrand = structuredClone(payload);
    demoState.paymentConfig.instaPayNumber = payload.instaPayNumber;
    demoState.paymentConfig.supportWhatsapp = payload.whatsappNumber;
    demoState.paymentConfig.activationSlaTextAr = `يتم التحقق والتفعيل خلال ${payload.activationWindowAr} عبر إنستاباي.`;
    demoState.paymentConfig.activationSlaTextEn = `Verified & activated within ${payload.activationWindowEn} via InstaPay.`;

    appendDemoAudit(
      'WEBSITE_BRAND_UPDATED',
      'WebsiteBrandSettings',
      'site_settings',
      null,
      'Updated mot7km.store brand & announcement config',
      prevJson,
      JSON.stringify({
        whatsappNumber: payload.whatsappNumber,
        instaPayNumber: payload.instaPayNumber,
        supportEmail: payload.supportEmail,
      })
    );
    return structuredClone(payload);
  },

  async getPricingCms(): Promise<{
    cohortCampaign: CohortCampaign;
    matrixRows: PricingMatrixRow[];
    roiSettings: RoiCalculatorSettings;
  }> {
    const res = await requestBackend<{
      cohortCampaign: CohortCampaign;
      matrixRows: PricingMatrixRow[];
      roiSettings: RoiCalculatorSettings;
    }>('/api/SuperAdmin/website/pricing-cms');
    if (res.ok) return res.data;
    return {
      cohortCampaign: structuredClone(demoState.cohortCampaign),
      matrixRows: structuredClone(demoState.pricingMatrix).sort((a, b) => a.sortOrder - b.sortOrder),
      roiSettings: structuredClone(demoState.roiSettings),
    };
  },

  async saveCohortCampaign(campaign: CohortCampaign): Promise<CohortCampaign> {
    const next: CohortCampaign = {
      ...campaign,
      claimedSpots: Math.max(0, Math.min(campaign.maxSpots, campaign.claimedSpots)),
      isActive: campaign.claimedSpots >= campaign.maxSpots ? false : campaign.isActive,
      updatedAt: new Date().toISOString(),
    };
    const res = await requestBackend<CohortCampaign>('/api/SuperAdmin/website/cohort-campaign', {
      method: 'PUT',
      body: JSON.stringify(next),
    });
    if (res.ok) return res.data;

    const beforeSpots = demoState.cohortCampaign.claimedSpots;
    demoState.cohortCampaign = structuredClone(next);
    appendDemoAudit(
      'COHORT_CAMPAIGN_UPDATED',
      'CohortCampaign',
      next.code,
      null,
      `Spots ${beforeSpots} -> ${next.claimedSpots}/${next.maxSpots} (active=${next.isActive})`
    );
    return structuredClone(next);
  },

  async savePricingMatrixRow(row: PricingMatrixRow): Promise<PricingMatrixRow> {
    const res = await requestBackend<PricingMatrixRow>('/api/SuperAdmin/website/pricing-matrix', {
      method: 'PUT',
      body: JSON.stringify(row),
    });
    if (res.ok) return res.data;
    const idx = demoState.pricingMatrix.findIndex((r) => r.id === row.id);
    if (idx >= 0) demoState.pricingMatrix[idx] = structuredClone(row);
    else demoState.pricingMatrix.push(structuredClone(row));
    appendDemoAudit('PRICING_MATRIX_SAVED', 'PricingMatrixRow', row.id, null, row.labelEn);
    return structuredClone(row);
  },

  async deletePricingMatrixRow(id: string): Promise<boolean> {
    const res = await requestBackend(`/api/SuperAdmin/website/pricing-matrix/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) return true;
    const prevLen = demoState.pricingMatrix.length;
    demoState.pricingMatrix = demoState.pricingMatrix.filter((r) => r.id !== id);
    if (demoState.pricingMatrix.length < prevLen) {
      appendDemoAudit('PRICING_MATRIX_DELETED', 'PricingMatrixRow', id, null);
    }
    return true;
  },

  async saveRoiSettings(settings: RoiCalculatorSettings): Promise<RoiCalculatorSettings> {
    const res = await requestBackend<RoiCalculatorSettings>('/api/SuperAdmin/website/roi-settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    if (res.ok) return res.data;
    demoState.roiSettings = structuredClone(settings);
    appendDemoAudit(
      'ROI_SETTINGS_UPDATED',
      'RoiSettings',
      'default',
      null,
      `Commission ${settings.defaultCommissionPct}%`
    );
    return structuredClone(settings);
  },

  async getBlogArticles(): Promise<{ articles: BlogArticle[]; redirects: UrlRedirect[] }> {
    const [artRes, redRes] = await Promise.all([
      requestBackend<BlogArticle[]>('/api/SuperAdmin/website/blog'),
      requestBackend<UrlRedirect[]>('/api/SuperAdmin/website/redirects'),
    ]);
    return {
      articles: artRes.ok ? artRes.data : structuredClone(demoState.blogArticles),
      redirects: redRes.ok ? redRes.data : structuredClone(demoState.urlRedirects),
    };
  },

  async upsertBlogArticle(
    article: BlogArticle
  ): Promise<{ article: BlogArticle; redirectCreated: UrlRedirect | null }> {
    const existing = demoState.blogArticles.find((a) => a.id === article.id);
    const updated: BlogArticle = {
      ...article,
      publishedAt:
        article.status === 'published' && !article.publishedAt
          ? new Date().toISOString()
          : article.publishedAt,
      updatedAt: new Date().toISOString(),
    };

    const res = await requestBackend<{ article: BlogArticle; redirectCreated?: UrlRedirect | null }>(
      '/api/SuperAdmin/website/blog',
      {
        method: existing ? 'PUT' : 'POST',
        body: JSON.stringify(updated),
      }
    );
    if (res.ok) {
      return {
        article: res.data.article,
        redirectCreated: res.data.redirectCreated ?? null,
      };
    }

    let redirectCreated: UrlRedirect | null = null;
    if (existing && existing.status === 'published' && existing.slug !== updated.slug) {
      redirectCreated = {
        id: `red-${Date.now()}`,
        sourcePath: `/blog/${existing.slug}`,
        destinationPath: `/blog/${updated.slug}`,
        statusCode: 301,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      demoState.urlRedirects.unshift(redirectCreated);
    }

    if (updated.isFeatured) {
      demoState.blogArticles = demoState.blogArticles.map((a) =>
        a.id === updated.id ? a : { ...a, isFeatured: false }
      );
    }

    const idx = demoState.blogArticles.findIndex((a) => a.id === updated.id);
    if (idx >= 0) demoState.blogArticles[idx] = structuredClone(updated);
    else demoState.blogArticles.unshift(structuredClone(updated));

    appendDemoAudit(
      updated.status === 'published' ? 'BLOG_ARTICLE_PUBLISHED' : 'BLOG_ARTICLE_SAVED',
      'BlogArticle',
      updated.id,
      null,
      `slug=${updated.slug} status=${updated.status}`
    );

    return {
      article: structuredClone(updated),
      redirectCreated,
    };
  },

  async getWebsiteLeads(stage?: WebsiteLeadStage | 'all'): Promise<WebsiteLead[]> {
    const qs = stage && stage !== 'all' ? `?stage=${encodeURIComponent(stage)}` : '';
    const res = await requestBackend<WebsiteLead[]>(`/api/SuperAdmin/website/leads${qs}`);
    if (res.ok) return res.data;
    const list =
      !stage || stage === 'all'
        ? demoState.websiteLeads
        : demoState.websiteLeads.filter((l) => l.stage === stage);
    return structuredClone(list);
  },

  async updateWebsiteLeadStage(
    id: string,
    stage: WebsiteLeadStage,
    notes?: string
  ): Promise<WebsiteLead | null> {
    const res = await requestBackend<WebsiteLead>(
      `/api/SuperAdmin/website/leads/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ stage, notes }) }
    );
    if (res.ok) return res.data;

    const lead = demoState.websiteLeads.find((l) => l.id === id);
    if (!lead) return null;
    const prevStage = lead.stage;
    lead.stage = stage;
    if (notes !== undefined) lead.notes = notes;
    lead.updatedAt = new Date().toISOString();
    appendDemoAudit(
      'LEAD_STAGE_UPDATED',
      'WebsiteLead',
      id,
      null,
      `${prevStage} -> ${stage}`
    );
    return structuredClone(lead);
  },

  async triggerWebsiteRevalidate(payload: RevalidatePayload): Promise<RevalidateResult> {
    const res = await requestBackend<RevalidateResult>('/api/SuperAdmin/website/revalidate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      demoState.lastRevalidation = res.data;
      return res.data;
    }
    const result: RevalidateResult = {
      revalidated: true,
      tags: payload.tags,
      paths: payload.paths ?? [],
      timestamp: new Date().toISOString(),
      targetUrl: demoState.websiteBrand.revalidateWebhookUrl,
    };
    demoState.lastRevalidation = result;
    appendDemoAudit(
      'WEBSITE_CACHE_REVALIDATED',
      'RevalidateWebhook',
      payload.tags.join(','),
      null,
      `paths=${result.paths.join(',') || '-'}`
    );
    return structuredClone(result);
  },

  // --- Module 3: Demo Templates & Simulator ---
  async getDemoTemplatesData(): Promise<{
    templates: DemoTemplate[];
    presets: DemoSimulatorPresets;
  }> {
    const res = await requestBackend<{ templates: DemoTemplate[]; presets: DemoSimulatorPresets }>(
      '/api/SuperAdmin/website/templates'
    );
    if (res.ok) return res.data;
    return {
      templates: structuredClone(demoState.demoTemplates).sort((a, b) => a.sortOrder - b.sortOrder),
      presets: structuredClone(demoState.simulatorPresets),
    };
  },

  async saveDemoTemplate(template: DemoTemplate): Promise<DemoTemplate> {
    const res = await requestBackend<DemoTemplate>('/api/SuperAdmin/website/templates', {
      method: 'PUT',
      body: JSON.stringify(template),
    });
    if (res.ok) return res.data;
    const idx = demoState.demoTemplates.findIndex((t) => t.id === template.id);
    if (idx >= 0) demoState.demoTemplates[idx] = structuredClone(template);
    else demoState.demoTemplates.push(structuredClone(template));
    appendDemoAudit('DEMO_TEMPLATE_SAVED', 'DemoTemplate', template.slug, null, template.nameEn);
    return structuredClone(template);
  },

  async saveSimulatorPresets(presets: DemoSimulatorPresets): Promise<DemoSimulatorPresets> {
    const res = await requestBackend<DemoSimulatorPresets>(
      '/api/SuperAdmin/website/simulator-presets',
      { method: 'PUT', body: JSON.stringify(presets) }
    );
    if (res.ok) return res.data;
    demoState.simulatorPresets = structuredClone(presets);
    appendDemoAudit('SIMULATOR_PRESETS_UPDATED', 'DemoSimulatorPresets', 'global', null);
    return structuredClone(presets);
  },

  // --- Module 5: Product Features & OS Roadmap ---
  async getFeaturesAndRoadmap(): Promise<{
    features: ProductFeatureItem[];
    roadmap: RoadmapOsModule[];
  }> {
    const res = await requestBackend<{ features: ProductFeatureItem[]; roadmap: RoadmapOsModule[] }>(
      '/api/SuperAdmin/website/features-roadmap'
    );
    if (res.ok) return res.data;
    return {
      features: structuredClone(demoState.productFeatures).sort((a, b) => a.sortOrder - b.sortOrder),
      roadmap: structuredClone(demoState.roadmapModules),
    };
  },

  async saveProductFeature(feature: ProductFeatureItem): Promise<ProductFeatureItem> {
    const res = await requestBackend<ProductFeatureItem>('/api/SuperAdmin/website/features', {
      method: 'PUT',
      body: JSON.stringify(feature),
    });
    if (res.ok) return res.data;
    const idx = demoState.productFeatures.findIndex((f) => f.id === feature.id);
    if (idx >= 0) demoState.productFeatures[idx] = structuredClone(feature);
    else demoState.productFeatures.push(structuredClone(feature));
    appendDemoAudit('PRODUCT_FEATURE_SAVED', 'ProductFeature', feature.key, null, feature.titleEn);
    return structuredClone(feature);
  },

  async saveRoadmapModule(mod: RoadmapOsModule): Promise<RoadmapOsModule> {
    const res = await requestBackend<RoadmapOsModule>('/api/SuperAdmin/website/roadmap', {
      method: 'PUT',
      body: JSON.stringify(mod),
    });
    if (res.ok) return res.data;
    const idx = demoState.roadmapModules.findIndex((m) => m.id === mod.id);
    if (idx >= 0) demoState.roadmapModules[idx] = structuredClone(mod);
    appendDemoAudit('ROADMAP_MODULE_UPDATED', 'RoadmapOsModule', mod.moduleKey, null, `status=${mod.status}`);
    return structuredClone(mod);
  },

  // --- Module 8 Waitlist ---
  async getRoadmapWaitlist(): Promise<RoadmapWaitlistEntry[]> {
    const res = await requestBackend<RoadmapWaitlistEntry[]>('/api/SuperAdmin/website/waitlist');
    return res.ok ? res.data : structuredClone(demoState.roadmapWaitlist);
  },

  async updateWaitlistStatus(
    id: string,
    status: RoadmapWaitlistEntry['status']
  ): Promise<RoadmapWaitlistEntry | null> {
    const res = await requestBackend<RoadmapWaitlistEntry>(
      `/api/SuperAdmin/website/waitlist/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    );
    if (res.ok) return res.data;
    const item = demoState.roadmapWaitlist.find((w) => w.id === id);
    if (!item) return null;
    item.status = status;
    appendDemoAudit('WAITLIST_STATUS_UPDATED', 'RoadmapWaitlist', id, null, `${item.moduleKey} -> ${status}`);
    return structuredClone(item);
  },

  // --- Module 6: FAQ, About Timeline, Pillars & Founding Team ---
  async getContentCms(): Promise<{
    faqs: FaqItem[];
    timeline: AboutTimelineItem[];
    pillars: AboutPillarItem[];
    team: TeamMemberItem[];
  }> {
    const res = await requestBackend<{
      faqs: FaqItem[];
      timeline: AboutTimelineItem[];
      pillars: AboutPillarItem[];
      team: TeamMemberItem[];
    }>('/api/SuperAdmin/website/content-cms');
    if (res.ok) return res.data;
    return {
      faqs: structuredClone(demoState.faqs).sort((a, b) => a.sortOrder - b.sortOrder),
      timeline: structuredClone(demoState.aboutTimeline).sort((a, b) => a.sortOrder - b.sortOrder),
      pillars: structuredClone(demoState.aboutPillars).sort((a, b) => a.sortOrder - b.sortOrder),
      team: structuredClone(demoState.teamMembers).sort((a, b) => a.sortOrder - b.sortOrder),
    };
  },

  async saveFaqItem(faq: FaqItem): Promise<FaqItem> {
    const res = await requestBackend<FaqItem>('/api/SuperAdmin/website/faq', {
      method: 'PUT',
      body: JSON.stringify(faq),
    });
    if (res.ok) return res.data;
    const idx = demoState.faqs.findIndex((f) => f.id === faq.id);
    if (idx >= 0) demoState.faqs[idx] = structuredClone(faq);
    else demoState.faqs.push(structuredClone(faq));
    appendDemoAudit('FAQ_SAVED', 'FaqItem', faq.id, null, faq.questionEn);
    return structuredClone(faq);
  },

  async deleteFaqItem(id: string): Promise<boolean> {
    const res = await requestBackend(`/api/SuperAdmin/website/faq/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) return true;
    demoState.faqs = demoState.faqs.filter((f) => f.id !== id);
    appendDemoAudit('FAQ_DELETED', 'FaqItem', id, null);
    return true;
  },

  async saveAboutTimeline(item: AboutTimelineItem): Promise<AboutTimelineItem> {
    const res = await requestBackend<AboutTimelineItem>('/api/SuperAdmin/website/about-timeline', {
      method: 'PUT',
      body: JSON.stringify(item),
    });
    if (res.ok) return res.data;
    const idx = demoState.aboutTimeline.findIndex((t) => t.id === item.id);
    if (idx >= 0) demoState.aboutTimeline[idx] = structuredClone(item);
    else demoState.aboutTimeline.push(structuredClone(item));
    appendDemoAudit('ABOUT_TIMELINE_SAVED', 'AboutTimeline', item.id, null, item.titleEn);
    return structuredClone(item);
  },

  async saveTeamMember(member: TeamMemberItem): Promise<TeamMemberItem> {
    const res = await requestBackend<TeamMemberItem>('/api/SuperAdmin/website/team', {
      method: 'PUT',
      body: JSON.stringify(member),
    });
    if (res.ok) return res.data;
    const idx = demoState.teamMembers.findIndex((m) => m.id === member.id);
    if (idx >= 0) demoState.teamMembers[idx] = structuredClone(member);
    else demoState.teamMembers.push(structuredClone(member));
    appendDemoAudit('TEAM_MEMBER_SAVED', 'TeamMember', member.id, null, member.email);
    return structuredClone(member);
  },

  // --- Module 7: Legal Documents & Versions ---
  async getLegalDocuments(): Promise<LegalDocumentVersion[]> {
    const res = await requestBackend<LegalDocumentVersion[]>('/api/SuperAdmin/website/legal');
    return res.ok ? res.data : structuredClone(demoState.legalDocs);
  },

  async saveLegalDocumentVersion(doc: LegalDocumentVersion): Promise<LegalDocumentVersion> {
    const nowIso = new Date().toISOString();
    const updated: LegalDocumentVersion = {
      ...doc,
      lastUpdatedAt: nowIso,
      publishedAt: doc.status === 'published' ? doc.publishedAt ?? nowIso : doc.publishedAt,
    };
    const res = await requestBackend<LegalDocumentVersion>('/api/SuperAdmin/website/legal', {
      method: 'PUT',
      body: JSON.stringify(updated),
    });
    if (res.ok) return res.data;

    if (updated.status === 'published') {
      demoState.legalDocs = demoState.legalDocs.map((d) =>
        d.docKey === updated.docKey && d.id !== updated.id ? { ...d, status: 'draft' } : d
      );
    }
    const idx = demoState.legalDocs.findIndex((d) => d.id === updated.id);
    if (idx >= 0) demoState.legalDocs[idx] = structuredClone(updated);
    else demoState.legalDocs.unshift(structuredClone(updated));

    appendDemoAudit(
      updated.status === 'published' ? 'LEGAL_VERSION_PUBLISHED' : 'LEGAL_DRAFT_SAVED',
      'LegalDocument',
      `${updated.docKey}@${updated.version}`,
      null,
      updated.changeNote
    );
    return structuredClone(updated);
  },

  // --- Module 9: Partner Referral Codes & Attribution ---
  async getPartnerReferrals(): Promise<PartnerReferralCode[]> {
    const res = await requestBackend<PartnerReferralCode[]>('/api/SuperAdmin/growth/partner-refs');
    return res.ok ? res.data : structuredClone(demoState.partnerReferrals);
  },

  async upsertPartnerReferral(partner: PartnerReferralCode): Promise<PartnerReferralCode> {
    const res = await requestBackend<PartnerReferralCode>('/api/SuperAdmin/growth/partner-refs', {
      method: 'PUT',
      body: JSON.stringify(partner),
    });
    if (res.ok) return res.data;
    const idx = demoState.partnerReferrals.findIndex((p) => p.id === partner.id);
    if (idx >= 0) demoState.partnerReferrals[idx] = structuredClone(partner);
    else demoState.partnerReferrals.unshift(structuredClone(partner));
    appendDemoAudit('PARTNER_REFERRAL_SAVED', 'PartnerReferral', partner.code, null, partner.partnerName);
    return structuredClone(partner);
  },

  // --- Module 10: Deletion Requests Queue ---
  async getDeletionRequests(): Promise<DeletionRequestItem[]> {
    const res = await requestBackend<DeletionRequestItem[]>('/api/SuperAdmin/compliance/deletions');
    return res.ok ? res.data : structuredClone(demoState.deletionRequests);
  },

  async updateDeletionRequest(
    id: string,
    patch: { status: DeletionStatus; checklist: DeletionChecklist; notes?: string }
  ): Promise<DeletionRequestItem | null> {
    const res = await requestBackend<DeletionRequestItem>(
      `/api/SuperAdmin/compliance/deletions/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) }
    );
    if (res.ok) return res.data;
    const item = demoState.deletionRequests.find((d) => d.id === id);
    if (!item) return null;
    item.status = patch.status;
    item.checklist = structuredClone(patch.checklist);
    if (patch.notes !== undefined) item.notes = patch.notes;
    if (patch.status === 'completed') item.completedAt = new Date().toISOString();
    appendDemoAudit(
      'DELETION_REQUEST_UPDATED',
      'DeletionRequest',
      item.requestCode,
      null,
      `status=${patch.status}`
    );
    return structuredClone(item);
  },

  // --- Section 3: SEO Overrides, Redirects & Media Library ---
  async getSeoAndMediaData(): Promise<{
    seoOverrides: SeoOverrideItem[];
    redirects: UrlRedirect[];
    mediaAssets: MediaAssetItem[];
  }> {
    const res = await requestBackend<{
      seoOverrides: SeoOverrideItem[];
      redirects: UrlRedirect[];
      mediaAssets: MediaAssetItem[];
    }>('/api/SuperAdmin/website/seo-media');
    if (res.ok) return res.data;
    return {
      seoOverrides: structuredClone(demoState.seoOverrides),
      redirects: structuredClone(demoState.urlRedirects),
      mediaAssets: structuredClone(demoState.mediaAssets),
    };
  },

  async saveSeoOverride(seo: SeoOverrideItem): Promise<SeoOverrideItem> {
    const updated: SeoOverrideItem = { ...seo, updatedAt: new Date().toISOString() };
    const res = await requestBackend<SeoOverrideItem>('/api/SuperAdmin/website/seo-overrides', {
      method: 'PUT',
      body: JSON.stringify(updated),
    });
    if (res.ok) return res.data;
    const idx = demoState.seoOverrides.findIndex((s) => s.id === updated.id);
    if (idx >= 0) demoState.seoOverrides[idx] = structuredClone(updated);
    else demoState.seoOverrides.unshift(structuredClone(updated));
    appendDemoAudit('SEO_OVERRIDE_SAVED', 'SeoOverride', updated.routePath, null);
    return structuredClone(updated);
  },

  async saveUrlRedirect(redirect: UrlRedirect): Promise<UrlRedirect> {
    const res = await requestBackend<UrlRedirect>('/api/SuperAdmin/website/redirects', {
      method: 'PUT',
      body: JSON.stringify(redirect),
    });
    if (res.ok) return res.data;
    const idx = demoState.urlRedirects.findIndex((r) => r.id === redirect.id);
    if (idx >= 0) demoState.urlRedirects[idx] = structuredClone(redirect);
    else demoState.urlRedirects.unshift(structuredClone(redirect));
    appendDemoAudit(
      'URL_REDIRECT_SAVED',
      'UrlRedirect',
      redirect.sourcePath,
      null,
      `${redirect.statusCode} -> ${redirect.destinationPath}`
    );
    return structuredClone(redirect);
  },

  async deleteUrlRedirect(id: string): Promise<boolean> {
    const res = await requestBackend(`/api/SuperAdmin/website/redirects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) return true;
    demoState.urlRedirects = demoState.urlRedirects.filter((r) => r.id !== id);
    return true;
  },

  async addMediaAsset(asset: MediaAssetItem): Promise<MediaAssetItem> {
    const res = await requestBackend<MediaAssetItem>('/api/SuperAdmin/website/media', {
      method: 'POST',
      body: JSON.stringify(asset),
    });
    if (res.ok) return res.data;
    demoState.mediaAssets.unshift(structuredClone(asset));
    appendDemoAudit('MEDIA_ASSET_ADDED', 'MediaAsset', asset.filename, null, asset.usageTag);
    return structuredClone(asset);
  },
};
