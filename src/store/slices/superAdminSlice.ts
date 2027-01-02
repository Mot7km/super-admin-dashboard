import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { superAdminApi } from '../../api/superAdminApi';
import { setDemoMode, setSidebarBadges, startLoading, stopLoading } from './uiSlice';
import type {
  AboutPillarItem,
  AboutTimelineItem,
  AdminRole,
  AdminTeamMember,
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
} from '../../types/superAdmin';

interface SuperAdminState {
  overview: OverviewKpis | null;
  overviewLoading: boolean;
  paymentRequests: ManualPaymentRequest[];
  paymentsLoading: boolean;
  tenants: TenantSummary[];
  tenantsLoading: boolean;
  tenantDetail: TenantDetail | null;
  tenantDetailLoading: boolean;
  plans: SubscriptionPlanConfig[];
  promoCodes: PromoCodeItem[];
  customOffers: CustomOfferItem[];
  socialChannels: SocialChannelConfig[];
  socialPosts: SocialPostItem[];
  paymentConfig: PaymentGatewayConfig | null;
  plansLoading: boolean;
  aiJobs: AiImportJob[];
  aiLoading: boolean;
  funnel: GrowthFunnelData | null;
  referrals: ReferralLeaderItem[];
  growthLoading: boolean;
  tickets: SupportTicketItem[];
  broadcasts: BroadcastHistoryItem[];
  supportLoading: boolean;
  auditLogs: AuditLogEntry[];
  admins: AdminTeamMember[];
  systemHealth: SystemHealthStatus | null;
  systemLogs: SystemLogEntry[];
  monthlyCosts: MonthlyCostsSummary | null;
  securityLoading: boolean;
  websiteSettings: WebsiteBrandSettings | null;
  cohortCampaign: CohortCampaign | null;
  pricingMatrix: PricingMatrixRow[];
  roiSettings: RoiCalculatorSettings | null;
  blogArticles: BlogArticle[];
  urlRedirects: UrlRedirect[];
  websiteLeads: WebsiteLead[];
  demoTemplates: DemoTemplate[];
  simulatorPresets: DemoSimulatorPresets | null;
  productFeatures: ProductFeatureItem[];
  roadmapModules: RoadmapOsModule[];
  roadmapWaitlist: RoadmapWaitlistEntry[];
  faqs: FaqItem[];
  aboutTimeline: AboutTimelineItem[];
  aboutPillars: AboutPillarItem[];
  teamMembers: TeamMemberItem[];
  legalDocs: LegalDocumentVersion[];
  partnerReferrals: PartnerReferralCode[];
  deletionRequests: DeletionRequestItem[];
  seoOverrides: SeoOverrideItem[];
  mediaAssets: MediaAssetItem[];
  lastRevalidation: RevalidateResult | null;
  cmsLoading: boolean;
}

const initialState: SuperAdminState = {
  overview: null,
  overviewLoading: false,
  paymentRequests: [],
  paymentsLoading: false,
  tenants: [],
  tenantsLoading: false,
  tenantDetail: null,
  tenantDetailLoading: false,
  plans: [],
  promoCodes: [],
  customOffers: [],
  socialChannels: [],
  socialPosts: [],
  paymentConfig: null,
  plansLoading: false,
  aiJobs: [],
  aiLoading: false,
  funnel: null,
  referrals: [],
  growthLoading: false,
  tickets: [],
  broadcasts: [],
  supportLoading: false,
  auditLogs: [],
  admins: [],
  systemHealth: null,
  systemLogs: [],
  monthlyCosts: null,
  securityLoading: false,
  websiteSettings: null,
  cohortCampaign: null,
  pricingMatrix: [],
  roiSettings: null,
  blogArticles: [],
  urlRedirects: [],
  websiteLeads: [],
  demoTemplates: [],
  simulatorPresets: null,
  productFeatures: [],
  roadmapModules: [],
  roadmapWaitlist: [],
  faqs: [],
  aboutTimeline: [],
  aboutPillars: [],
  teamMembers: [],
  legalDocs: [],
  partnerReferrals: [],
  deletionRequests: [],
  seoOverrides: [],
  mediaAssets: [],
  lastRevalidation: null,
  cmsLoading: false,
};

export const fetchSidebarBadges = createAsyncThunk(
  'superAdmin/fetchSidebarBadges',
  async (_, { dispatch }) => {
    const [overview, aiJobs, tickets, newLeads, deletions] = await Promise.all([
      superAdminApi.getOverview(),
      superAdminApi.getAiImports('failed'),
      superAdminApi.getSupportTickets(),
      superAdminApi.getWebsiteLeads('new'),
      superAdminApi.getDeletionRequests(),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    dispatch(
      setSidebarBadges({
        pendingPayments: overview.pendingPaymentsCount,
        expiringTrials: overview.trialsExpiringIn48h,
        failedAi: aiJobs.length,
        openTickets: tickets.filter((t) => t.status === 'open').length,
        newLeads: newLeads.length,
        pendingDeletions: deletions.filter(
          (d) => d.status === 'pending' || d.status === 'in_progress'
        ).length,
      })
    );
  }
);

export const fetchOverviewData = createAsyncThunk(
  'superAdmin/fetchOverviewData',
  async (_, { dispatch }) => {
    const [overview, pendingPayments, expiringTenants, monthlyCosts] = await Promise.all([
      superAdminApi.getOverview(),
      superAdminApi.getPaymentRequests('pending_verification'),
      superAdminApi.getTenants({ filter: 'expiring_48h' }),
      superAdminApi.getMonthlyCosts(),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return { overview, pendingPayments, expiringTenants, monthlyCosts };
  }
);

export const fetchMonthlyCostsThunk = createAsyncThunk(
  'superAdmin/fetchMonthlyCosts',
  async (_, { dispatch }) => {
    const monthlyCosts = await superAdminApi.getMonthlyCosts();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return monthlyCosts;
  }
);

export const upsertExpenseThunk = createAsyncThunk(
  'superAdmin/upsertExpense',
  async (item: MonthlyExpenseItem) => {
    return superAdminApi.upsertExpenseItem(item);
  }
);

export const deleteExpenseThunk = createAsyncThunk(
  'superAdmin/deleteExpense',
  async (id: string) => {
    return superAdminApi.deleteExpenseItem(id);
  }
);

export const fetchPaymentRequestsThunk = createAsyncThunk(
  'superAdmin/fetchPaymentRequests',
  async (status: PaymentRequestStatus | 'all', { dispatch }) => {
    const list = await superAdminApi.getPaymentRequests(status);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return list;
  }
);

export const approvePaymentThunk = createAsyncThunk(
  'superAdmin/approvePayment',
  async (
    payload: {
      id: string;
      appliedDiscountPercent: number;
      promoCode?: string | null;
      adminNote?: string;
      currentFilter: PaymentRequestStatus | 'all';
    },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'fullscreen' }));
    try {
      const updated = await superAdminApi.approvePaymentRequest(payload.id, {
        appliedDiscountPercent: payload.appliedDiscountPercent,
        promoCode: payload.promoCode,
        adminNote: payload.adminNote,
      });
      await dispatch(fetchPaymentRequestsThunk(payload.currentFilter));
      await dispatch(fetchPricingCmsThunk());
      await dispatch(fetchSidebarBadges());
      return updated;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const rejectPaymentThunk = createAsyncThunk(
  'superAdmin/rejectPayment',
  async (
    payload: { id: string; adminNote: string; currentFilter: PaymentRequestStatus | 'all' },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'fullscreen' }));
    try {
      const updated = await superAdminApi.rejectPaymentRequest(payload.id, payload.adminNote);
      await dispatch(fetchPaymentRequestsThunk(payload.currentFilter));
      await dispatch(fetchPricingCmsThunk());
      await dispatch(fetchSidebarBadges());
      return updated;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchTenantsThunk = createAsyncThunk(
  'superAdmin/fetchTenants',
  async (
    params: {
      search?: string;
      planId?: PlanId | 'all';
      status?: TenantStatus | 'all';
      filter?: 'all' | 'expiring_48h' | 'zero_products' | 'free_limit_reached';
    },
    { dispatch }
  ) => {
    const list = await superAdminApi.getTenants(params);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return list;
  }
);

export const fetchTenantDetailThunk = createAsyncThunk(
  'superAdmin/fetchTenantDetail',
  async (tenantId: string, { dispatch }) => {
    const detail = await superAdminApi.getTenantDetail(tenantId);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return detail;
  }
);

export const extendTrialThunk = createAsyncThunk(
  'superAdmin/extendTrial',
  async (payload: { tenantId: string; days: number; reason: string }, { dispatch }) => {
    dispatch(startLoading({ mode: 'fullscreen' }));
    try {
      await superAdminApi.extendTrial(payload.tenantId, payload.days, payload.reason);
      await dispatch(fetchTenantDetailThunk(payload.tenantId));
      await dispatch(fetchSidebarBadges());
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const overrideSubscriptionThunk = createAsyncThunk(
  'superAdmin/overrideSubscription',
  async (
    payload: {
      tenantId: string;
      planId: PlanId;
      durationDays: number;
      isFoundingMember: boolean;
      reason: string;
    },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'fullscreen' }));
    try {
      await superAdminApi.overrideSubscription(payload.tenantId, payload);
      await dispatch(fetchTenantDetailThunk(payload.tenantId));
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const suspendTenantThunk = createAsyncThunk(
  'superAdmin/suspendTenant',
  async (
    payload: { tenantId: string; isSuspended: boolean; reason: string },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'fullscreen' }));
    try {
      await superAdminApi.suspendTenant(payload.tenantId, payload.isSuspended, payload.reason);
      await dispatch(fetchTenantDetailThunk(payload.tenantId));
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchPlansAndConfigThunk = createAsyncThunk(
  'superAdmin/fetchPlansAndConfig',
  async (_, { dispatch }) => {
    const [plans, promoCodes, paymentConfig] = await Promise.all([
      superAdminApi.getPlans(),
      superAdminApi.getPromoCodes(),
      superAdminApi.getPaymentConfig(),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return { plans, promoCodes, paymentConfig };
  }
);

export const savePlanThunk = createAsyncThunk(
  'superAdmin/savePlan',
  async (plan: SubscriptionPlanConfig, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.updatePlan(plan);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const savePaymentConfigThunk = createAsyncThunk(
  'superAdmin/savePaymentConfig',
  async (config: PaymentGatewayConfig, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.updatePaymentConfig(config);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const upsertPromoCodeThunk = createAsyncThunk(
  'superAdmin/upsertPromoCode',
  async (promo: PromoCodeItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.upsertPromoCode(promo);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchCustomOffersThunk = createAsyncThunk(
  'superAdmin/fetchCustomOffers',
  async (_, { dispatch }) => {
    const list = await superAdminApi.getCustomOffers();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return list;
  }
);

export const upsertCustomOfferThunk = createAsyncThunk(
  'superAdmin/upsertCustomOffer',
  async (offer: CustomOfferItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.upsertCustomOffer(offer);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const deleteCustomOfferThunk = createAsyncThunk(
  'superAdmin/deleteCustomOffer',
  async (id: string, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.deleteCustomOffer(id);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchSocialMediaThunk = createAsyncThunk(
  'superAdmin/fetchSocialMedia',
  async (_, { dispatch }) => {
    const data = await superAdminApi.getSocialMediaData();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return data;
  }
);

export const upsertSocialPostThunk = createAsyncThunk(
  'superAdmin/upsertSocialPost',
  async (post: SocialPostItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.upsertSocialPost(post);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const publishSocialPostNowThunk = createAsyncThunk(
  'superAdmin/publishSocialPostNow',
  async (id: string, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.publishSocialPostNow(id);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const deleteSocialPostThunk = createAsyncThunk(
  'superAdmin/deleteSocialPost',
  async (id: string, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.deleteSocialPost(id);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const toggleSocialChannelThunk = createAsyncThunk(
  'superAdmin/toggleSocialChannel',
  async (payload: { platform: SocialPlatform; isConnected: boolean }, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.toggleSocialChannel(payload.platform, payload.isConnected);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchAiImportsThunk = createAsyncThunk(
  'superAdmin/fetchAiImports',
  async (status: AiImportStatus | 'all', { dispatch }) => {
    const jobs = await superAdminApi.getAiImports(status);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return jobs;
  }
);

export const submitWhiteGloveImportThunk = createAsyncThunk(
  'superAdmin/submitWhiteGloveImport',
  async (
    payload: { tenantId: string; filesCount: number; refreshStatus?: AiImportStatus | 'all' },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'fullscreen' }));
    try {
      const job = await superAdminApi.submitWhiteGloveImport(payload.tenantId, payload.filesCount);
      if (payload.refreshStatus) {
        await dispatch(fetchAiImportsThunk(payload.refreshStatus));
      } else {
        await dispatch(fetchTenantDetailThunk(payload.tenantId));
      }
      return job;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const grantAiQuotaThunk = createAsyncThunk(
  'superAdmin/grantAiQuota',
  async (payload: { tenantId: string; extraImports: number; reason: string }, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      await superAdminApi.grantAiQuota(payload.tenantId, payload.extraImports, payload.reason);
      await dispatch(fetchTenantDetailThunk(payload.tenantId));
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchGrowthDataThunk = createAsyncThunk(
  'superAdmin/fetchGrowthData',
  async (_, { dispatch }) => {
    const [funnel, referrals] = await Promise.all([
      superAdminApi.getGrowthFunnel(),
      superAdminApi.getReferralLeaders(),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return { funnel, referrals };
  }
);

export const grantReferralRewardThunk = createAsyncThunk(
  'superAdmin/grantReferralReward',
  async (tenantId: string, { dispatch }) => {
    dispatch(startLoading({ mode: 'fullscreen' }));
    try {
      await superAdminApi.grantReferralReward(tenantId);
      await dispatch(fetchGrowthDataThunk());
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchSupportDataThunk = createAsyncThunk(
  'superAdmin/fetchSupportData',
  async (_, { dispatch }) => {
    const [tickets, broadcasts] = await Promise.all([
      superAdminApi.getSupportTickets(),
      superAdminApi.getBroadcasts(),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return { tickets, broadcasts };
  }
);

export const updateTicketStatusThunk = createAsyncThunk(
  'superAdmin/updateTicketStatus',
  async (payload: { id: string; status: SupportTicketItem['status'] }, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      await superAdminApi.updateTicketStatus(payload.id, payload.status);
      await dispatch(fetchSupportDataThunk());
      await dispatch(fetchSidebarBadges());
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const sendBroadcastThunk = createAsyncThunk(
  'superAdmin/sendBroadcast',
  async (
    payload: {
      title: string;
      body: string;
      targetSegment: BroadcastHistoryItem['targetSegment'];
    },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'fullscreen' }));
    try {
      const sent = await superAdminApi.sendBroadcast(payload);
      await dispatch(fetchSupportDataThunk());
      return sent;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchSecurityDataThunk = createAsyncThunk(
  'superAdmin/fetchSecurityData',
  async (_, { dispatch }) => {
    const [auditLogs, admins, systemHealth, systemLogs] = await Promise.all([
      superAdminApi.getAuditLogs(),
      superAdminApi.getAdminTeam(),
      superAdminApi.getSystemHealth(),
      superAdminApi.getSystemLogs(),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return { auditLogs, admins, systemHealth, systemLogs };
  }
);

export const updateAdminRoleThunk = createAsyncThunk(
  'superAdmin/updateAdminRole',
  async (payload: { id: string; role: AdminRole; isActive: boolean }, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      await superAdminApi.updateAdminRole(payload.id, payload.role, payload.isActive);
      await dispatch(fetchSecurityDataThunk());
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchWebsiteSettingsThunk = createAsyncThunk(
  'superAdmin/fetchWebsiteSettings',
  async (_, { dispatch }) => {
    const data = await superAdminApi.getWebsiteSettings();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return data;
  }
);

export const saveWebsiteSettingsThunk = createAsyncThunk(
  'superAdmin/saveWebsiteSettings',
  async (
    payload: { settings: WebsiteBrandSettings; revalidate?: boolean },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const saved = await superAdminApi.saveWebsiteSettings(payload.settings);
      let revalidated: RevalidateResult | null = null;
      if (payload.revalidate) {
        revalidated = await superAdminApi.triggerWebsiteRevalidate({
          tags: ['site:brand'],
          paths: ['/', '/contact'],
        });
      }
      dispatch(setDemoMode(superAdminApi.isDemoMode()));
      return { saved, revalidated };
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchPricingCmsThunk = createAsyncThunk(
  'superAdmin/fetchPricingCms',
  async (_, { dispatch }) => {
    const data = await superAdminApi.getPricingCms();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return data;
  }
);

export const saveCohortCampaignThunk = createAsyncThunk(
  'superAdmin/saveCohortCampaign',
  async (campaign: CohortCampaign, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const saved = await superAdminApi.saveCohortCampaign(campaign);
      dispatch(setDemoMode(superAdminApi.isDemoMode()));
      return saved;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const savePricingMatrixRowThunk = createAsyncThunk(
  'superAdmin/savePricingMatrixRow',
  async (row: PricingMatrixRow, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const saved = await superAdminApi.savePricingMatrixRow(row);
      dispatch(setDemoMode(superAdminApi.isDemoMode()));
      return saved;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const deletePricingMatrixRowThunk = createAsyncThunk(
  'superAdmin/deletePricingMatrixRow',
  async (id: string, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      await superAdminApi.deletePricingMatrixRow(id);
      dispatch(setDemoMode(superAdminApi.isDemoMode()));
      return id;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const saveRoiSettingsThunk = createAsyncThunk(
  'superAdmin/saveRoiSettings',
  async (settings: RoiCalculatorSettings, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const saved = await superAdminApi.saveRoiSettings(settings);
      dispatch(setDemoMode(superAdminApi.isDemoMode()));
      return saved;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchBlogCmsThunk = createAsyncThunk(
  'superAdmin/fetchBlogCms',
  async (_, { dispatch }) => {
    const data = await superAdminApi.getBlogArticles();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return data;
  }
);

export const upsertBlogArticleThunk = createAsyncThunk(
  'superAdmin/upsertBlogArticle',
  async (
    payload: { article: BlogArticle; revalidate?: boolean },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const res = await superAdminApi.upsertBlogArticle(payload.article);
      let revalidated: RevalidateResult | null = null;
      if (payload.revalidate) {
        revalidated = await superAdminApi.triggerWebsiteRevalidate({
          tags: ['site:blog'],
          paths: ['/blog', `/blog/${res.article.slug}`, '/sitemap.xml'],
        });
      }
      await dispatch(fetchBlogCmsThunk());
      return { ...res, revalidated };
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchWebsiteLeadsThunk = createAsyncThunk(
  'superAdmin/fetchWebsiteLeads',
  async (stage: WebsiteLeadStage | 'all' = 'all', { dispatch }) => {
    const list = await superAdminApi.getWebsiteLeads(stage);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return list;
  }
);

export const updateWebsiteLeadThunk = createAsyncThunk(
  'superAdmin/updateWebsiteLead',
  async (
    payload: { id: string; stage: WebsiteLeadStage; notes?: string },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const updated = await superAdminApi.updateWebsiteLeadStage(
        payload.id,
        payload.stage,
        payload.notes
      );
      await dispatch(fetchSidebarBadges());
      return updated;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const triggerWebsiteRevalidateThunk = createAsyncThunk(
  'superAdmin/triggerWebsiteRevalidate',
  async (payload: RevalidatePayload, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const result = await superAdminApi.triggerWebsiteRevalidate(payload);
      dispatch(setDemoMode(superAdminApi.isDemoMode()));
      return result;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchDemoTemplatesThunk = createAsyncThunk(
  'superAdmin/fetchDemoTemplates',
  async (_, { dispatch }) => {
    const data = await superAdminApi.getDemoTemplatesData();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return data;
  }
);

export const saveDemoTemplateThunk = createAsyncThunk(
  'superAdmin/saveDemoTemplate',
  async (
    payload: { template: DemoTemplate; revalidate?: boolean },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const saved = await superAdminApi.saveDemoTemplate(payload.template);
      let revalidated: RevalidateResult | null = null;
      if (payload.revalidate) {
        revalidated = await superAdminApi.triggerWebsiteRevalidate({
          tags: ['site:templates'],
          paths: ['/demo', '/'],
        });
      }
      return { saved, revalidated };
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const saveSimulatorPresetsThunk = createAsyncThunk(
  'superAdmin/saveSimulatorPresets',
  async (presets: DemoSimulatorPresets, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.saveSimulatorPresets(presets);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchFeaturesRoadmapThunk = createAsyncThunk(
  'superAdmin/fetchFeaturesRoadmap',
  async (_, { dispatch }) => {
    const data = await superAdminApi.getFeaturesAndRoadmap();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return data;
  }
);

export const saveProductFeatureThunk = createAsyncThunk(
  'superAdmin/saveProductFeature',
  async (feature: ProductFeatureItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.saveProductFeature(feature);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const saveRoadmapModuleThunk = createAsyncThunk(
  'superAdmin/saveRoadmapModule',
  async (mod: RoadmapOsModule, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const saved = await superAdminApi.saveRoadmapModule(mod);
      const revalidated = await superAdminApi.triggerWebsiteRevalidate({
        tags: ['site:features'],
        paths: ['/features', '/'],
      });
      return { saved, revalidated };
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchRoadmapWaitlistThunk = createAsyncThunk(
  'superAdmin/fetchRoadmapWaitlist',
  async (_, { dispatch }) => {
    const list = await superAdminApi.getRoadmapWaitlist();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return list;
  }
);

export const updateWaitlistStatusThunk = createAsyncThunk(
  'superAdmin/updateWaitlistStatus',
  async (payload: { id: string; status: RoadmapWaitlistEntry['status'] }, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.updateWaitlistStatus(payload.id, payload.status);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchContentCmsThunk = createAsyncThunk(
  'superAdmin/fetchContentCms',
  async (_, { dispatch }) => {
    const data = await superAdminApi.getContentCms();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return data;
  }
);

export const saveFaqItemThunk = createAsyncThunk(
  'superAdmin/saveFaqItem',
  async (faq: FaqItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.saveFaqItem(faq);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const deleteFaqItemThunk = createAsyncThunk(
  'superAdmin/deleteFaqItem',
  async (id: string, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      await superAdminApi.deleteFaqItem(id);
      return id;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const saveAboutTimelineThunk = createAsyncThunk(
  'superAdmin/saveAboutTimeline',
  async (item: AboutTimelineItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.saveAboutTimeline(item);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const saveTeamMemberThunk = createAsyncThunk(
  'superAdmin/saveTeamMember',
  async (member: TeamMemberItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.saveTeamMember(member);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchLegalDocumentsThunk = createAsyncThunk(
  'superAdmin/fetchLegalDocuments',
  async (_, { dispatch }) => {
    const docs = await superAdminApi.getLegalDocuments();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return docs;
  }
);

export const saveLegalDocumentVersionThunk = createAsyncThunk(
  'superAdmin/saveLegalDocumentVersion',
  async (
    payload: { doc: LegalDocumentVersion; revalidate?: boolean },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const saved = await superAdminApi.saveLegalDocumentVersion(payload.doc);
      let revalidated: RevalidateResult | null = null;
      if (payload.revalidate) {
        revalidated = await superAdminApi.triggerWebsiteRevalidate({
          tags: ['site:legal'],
          paths: ['/privacy', '/terms', '/usage', '/delete-account'],
        });
      }
      await dispatch(fetchLegalDocumentsThunk());
      return { saved, revalidated };
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchPartnerReferralsThunk = createAsyncThunk(
  'superAdmin/fetchPartnerReferrals',
  async (_, { dispatch }) => {
    const list = await superAdminApi.getPartnerReferrals();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return list;
  }
);

export const upsertPartnerReferralThunk = createAsyncThunk(
  'superAdmin/upsertPartnerReferral',
  async (partner: PartnerReferralCode, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.upsertPartnerReferral(partner);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchDeletionRequestsThunk = createAsyncThunk(
  'superAdmin/fetchDeletionRequests',
  async (_, { dispatch }) => {
    const list = await superAdminApi.getDeletionRequests();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return list;
  }
);

export const updateDeletionRequestThunk = createAsyncThunk(
  'superAdmin/updateDeletionRequest',
  async (
    payload: {
      id: string;
      status: DeletionStatus;
      checklist: DeletionChecklist;
      notes?: string;
    },
    { dispatch }
  ) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const updated = await superAdminApi.updateDeletionRequest(payload.id, {
        status: payload.status,
        checklist: payload.checklist,
        notes: payload.notes,
      });
      await dispatch(fetchSidebarBadges());
      return updated;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const fetchSeoAndMediaThunk = createAsyncThunk(
  'superAdmin/fetchSeoAndMedia',
  async (_, { dispatch }) => {
    const data = await superAdminApi.getSeoAndMediaData();
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return data;
  }
);

export const saveSeoOverrideThunk = createAsyncThunk(
  'superAdmin/saveSeoOverride',
  async (seo: SeoOverrideItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      const saved = await superAdminApi.saveSeoOverride(seo);
      const revalidated = await superAdminApi.triggerWebsiteRevalidate({
        tags: ['site:seo'],
        paths: [saved.routePath],
      });
      return { saved, revalidated };
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const saveUrlRedirectThunk = createAsyncThunk(
  'superAdmin/saveUrlRedirect',
  async (redirect: UrlRedirect, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.saveUrlRedirect(redirect);
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const deleteUrlRedirectThunk = createAsyncThunk(
  'superAdmin/deleteUrlRedirect',
  async (id: string, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      await superAdminApi.deleteUrlRedirect(id);
      return id;
    } finally {
      dispatch(stopLoading());
    }
  }
);

export const addMediaAssetThunk = createAsyncThunk(
  'superAdmin/addMediaAsset',
  async (asset: MediaAssetItem, { dispatch }) => {
    dispatch(startLoading({ mode: 'spinner' }));
    try {
      return await superAdminApi.addMediaAsset(asset);
    } finally {
      dispatch(stopLoading());
    }
  }
);

const superAdminSlice = createSlice({
  name: 'superAdmin',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOverviewData.pending, (state) => {
        state.overviewLoading = true;
      })
      .addCase(fetchOverviewData.fulfilled, (state, action) => {
        state.overviewLoading = false;
        state.overview = action.payload.overview;
        state.paymentRequests = action.payload.pendingPayments;
        state.tenants = action.payload.expiringTenants;
        state.monthlyCosts = action.payload.monthlyCosts;
      })
      .addCase(fetchOverviewData.rejected, (state) => {
        state.overviewLoading = false;
      })
      .addCase(fetchMonthlyCostsThunk.fulfilled, (state, action) => {
        state.monthlyCosts = action.payload;
      })
      .addCase(upsertExpenseThunk.fulfilled, (state, action) => {
        state.monthlyCosts = action.payload;
      })
      .addCase(deleteExpenseThunk.fulfilled, (state, action) => {
        state.monthlyCosts = action.payload;
      })
      .addCase(fetchPaymentRequestsThunk.pending, (state) => {
        state.paymentsLoading = true;
      })
      .addCase(fetchPaymentRequestsThunk.fulfilled, (state, action) => {
        state.paymentsLoading = false;
        state.paymentRequests = action.payload;
      })
      .addCase(fetchPaymentRequestsThunk.rejected, (state) => {
        state.paymentsLoading = false;
      })
      .addCase(fetchTenantsThunk.pending, (state) => {
        state.tenantsLoading = true;
      })
      .addCase(fetchTenantsThunk.fulfilled, (state, action) => {
        state.tenantsLoading = false;
        state.tenants = action.payload;
      })
      .addCase(fetchTenantsThunk.rejected, (state) => {
        state.tenantsLoading = false;
      })
      .addCase(fetchTenantDetailThunk.pending, (state) => {
        state.tenantDetailLoading = true;
      })
      .addCase(fetchTenantDetailThunk.fulfilled, (state, action) => {
        state.tenantDetailLoading = false;
        state.tenantDetail = action.payload;
      })
      .addCase(fetchTenantDetailThunk.rejected, (state) => {
        state.tenantDetailLoading = false;
      })
      .addCase(fetchPlansAndConfigThunk.pending, (state) => {
        state.plansLoading = true;
      })
      .addCase(fetchPlansAndConfigThunk.fulfilled, (state, action) => {
        state.plansLoading = false;
        state.plans = action.payload.plans;
        state.promoCodes = action.payload.promoCodes;
        state.paymentConfig = action.payload.paymentConfig;
      })
      .addCase(fetchPlansAndConfigThunk.rejected, (state) => {
        state.plansLoading = false;
      })
      .addCase(savePlanThunk.fulfilled, (state, action) => {
        const idx = state.plans.findIndex((p) => p.planId === action.payload.planId);
        if (idx >= 0) state.plans[idx] = action.payload;
      })
      .addCase(savePaymentConfigThunk.fulfilled, (state, action) => {
        state.paymentConfig = action.payload;
      })
      .addCase(upsertPromoCodeThunk.fulfilled, (state, action) => {
        const idx = state.promoCodes.findIndex((p) => p.id === action.payload.id);
        if (idx >= 0) state.promoCodes[idx] = action.payload;
        else state.promoCodes.unshift(action.payload);
      })
      .addCase(fetchCustomOffersThunk.fulfilled, (state, action) => {
        state.customOffers = action.payload;
      })
      .addCase(upsertCustomOfferThunk.fulfilled, (state, action) => {
        const idx = state.customOffers.findIndex((o) => o.id === action.payload.id);
        if (idx >= 0) state.customOffers[idx] = action.payload;
        else state.customOffers.unshift(action.payload);
      })
      .addCase(deleteCustomOfferThunk.fulfilled, (state, action) => {
        state.customOffers = state.customOffers.filter((o) => o.id !== action.payload);
      })
      .addCase(fetchSocialMediaThunk.fulfilled, (state, action) => {
        state.socialChannels = action.payload.channels;
        state.socialPosts = action.payload.posts;
      })
      .addCase(upsertSocialPostThunk.fulfilled, (state, action) => {
        const idx = state.socialPosts.findIndex((p) => p.id === action.payload.id);
        if (idx >= 0) state.socialPosts[idx] = action.payload;
        else state.socialPosts.unshift(action.payload);
      })
      .addCase(publishSocialPostNowThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        const idx = state.socialPosts.findIndex((p) => p.id === action.payload?.id);
        if (idx >= 0) state.socialPosts[idx] = action.payload;
      })
      .addCase(deleteSocialPostThunk.fulfilled, (state, action) => {
        state.socialPosts = state.socialPosts.filter((p) => p.id !== action.payload);
      })
      .addCase(toggleSocialChannelThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        const idx = state.socialChannels.findIndex(
          (c) => c.platform === action.payload?.platform
        );
        if (idx >= 0) state.socialChannels[idx] = action.payload;
      })
      .addCase(fetchAiImportsThunk.pending, (state) => {
        state.aiLoading = true;
      })
      .addCase(fetchAiImportsThunk.fulfilled, (state, action) => {
        state.aiLoading = false;
        state.aiJobs = action.payload;
      })
      .addCase(fetchAiImportsThunk.rejected, (state) => {
        state.aiLoading = false;
      })
      .addCase(fetchGrowthDataThunk.pending, (state) => {
        state.growthLoading = true;
      })
      .addCase(fetchGrowthDataThunk.fulfilled, (state, action) => {
        state.growthLoading = false;
        state.funnel = action.payload.funnel;
        state.referrals = action.payload.referrals;
      })
      .addCase(fetchGrowthDataThunk.rejected, (state) => {
        state.growthLoading = false;
      })
      .addCase(fetchSupportDataThunk.pending, (state) => {
        state.supportLoading = true;
      })
      .addCase(fetchSupportDataThunk.fulfilled, (state, action) => {
        state.supportLoading = false;
        state.tickets = action.payload.tickets;
        state.broadcasts = action.payload.broadcasts;
      })
      .addCase(fetchSupportDataThunk.rejected, (state) => {
        state.supportLoading = false;
      })
      .addCase(fetchSecurityDataThunk.pending, (state) => {
        state.securityLoading = true;
      })
      .addCase(fetchSecurityDataThunk.fulfilled, (state, action) => {
        state.securityLoading = false;
        state.auditLogs = action.payload.auditLogs;
        state.admins = action.payload.admins;
        state.systemHealth = action.payload.systemHealth;
        state.systemLogs = action.payload.systemLogs;
      })
      .addCase(fetchSecurityDataThunk.rejected, (state) => {
        state.securityLoading = false;
      })
      .addCase(fetchWebsiteSettingsThunk.pending, (state) => {
        state.cmsLoading = true;
      })
      .addCase(fetchWebsiteSettingsThunk.fulfilled, (state, action) => {
        state.cmsLoading = false;
        state.websiteSettings = action.payload;
      })
      .addCase(fetchWebsiteSettingsThunk.rejected, (state) => {
        state.cmsLoading = false;
      })
      .addCase(saveWebsiteSettingsThunk.fulfilled, (state, action) => {
        state.websiteSettings = action.payload.saved;
        if (action.payload.revalidated) {
          state.lastRevalidation = action.payload.revalidated;
        }
      })
      .addCase(fetchPricingCmsThunk.fulfilled, (state, action) => {
        state.cohortCampaign = action.payload.cohortCampaign;
        state.pricingMatrix = action.payload.matrixRows;
        state.roiSettings = action.payload.roiSettings;
      })
      .addCase(saveCohortCampaignThunk.fulfilled, (state, action) => {
        state.cohortCampaign = action.payload;
      })
      .addCase(savePricingMatrixRowThunk.fulfilled, (state, action) => {
        const idx = state.pricingMatrix.findIndex((r) => r.id === action.payload.id);
        if (idx >= 0) state.pricingMatrix[idx] = action.payload;
        else state.pricingMatrix.push(action.payload);
      })
      .addCase(deletePricingMatrixRowThunk.fulfilled, (state, action) => {
        state.pricingMatrix = state.pricingMatrix.filter((r) => r.id !== action.payload);
      })
      .addCase(saveRoiSettingsThunk.fulfilled, (state, action) => {
        state.roiSettings = action.payload;
      })
      .addCase(fetchBlogCmsThunk.pending, (state) => {
        state.cmsLoading = true;
      })
      .addCase(fetchBlogCmsThunk.fulfilled, (state, action) => {
        state.cmsLoading = false;
        state.blogArticles = action.payload.articles;
        state.urlRedirects = action.payload.redirects;
      })
      .addCase(fetchBlogCmsThunk.rejected, (state) => {
        state.cmsLoading = false;
      })
      .addCase(upsertBlogArticleThunk.fulfilled, (state, action) => {
        if (action.payload.revalidated) {
          state.lastRevalidation = action.payload.revalidated;
        }
      })
      .addCase(fetchWebsiteLeadsThunk.pending, (state) => {
        state.cmsLoading = true;
      })
      .addCase(fetchWebsiteLeadsThunk.fulfilled, (state, action) => {
        state.cmsLoading = false;
        state.websiteLeads = action.payload;
      })
      .addCase(fetchWebsiteLeadsThunk.rejected, (state) => {
        state.cmsLoading = false;
      })
      .addCase(updateWebsiteLeadThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        const idx = state.websiteLeads.findIndex((l) => l.id === action.payload?.id);
        if (idx >= 0) state.websiteLeads[idx] = action.payload;
      })
      .addCase(triggerWebsiteRevalidateThunk.fulfilled, (state, action) => {
        state.lastRevalidation = action.payload;
      })
      .addCase(fetchDemoTemplatesThunk.fulfilled, (state, action) => {
        state.demoTemplates = action.payload.templates;
        state.simulatorPresets = action.payload.presets;
      })
      .addCase(saveDemoTemplateThunk.fulfilled, (state, action) => {
        const idx = state.demoTemplates.findIndex((t) => t.id === action.payload.saved.id);
        if (idx >= 0) state.demoTemplates[idx] = action.payload.saved;
        else state.demoTemplates.push(action.payload.saved);
        if (action.payload.revalidated) state.lastRevalidation = action.payload.revalidated;
      })
      .addCase(saveSimulatorPresetsThunk.fulfilled, (state, action) => {
        state.simulatorPresets = action.payload;
      })
      .addCase(fetchFeaturesRoadmapThunk.fulfilled, (state, action) => {
        state.productFeatures = action.payload.features;
        state.roadmapModules = action.payload.roadmap;
      })
      .addCase(saveProductFeatureThunk.fulfilled, (state, action) => {
        const idx = state.productFeatures.findIndex((f) => f.id === action.payload.id);
        if (idx >= 0) state.productFeatures[idx] = action.payload;
        else state.productFeatures.push(action.payload);
      })
      .addCase(saveRoadmapModuleThunk.fulfilled, (state, action) => {
        const idx = state.roadmapModules.findIndex((m) => m.id === action.payload.saved.id);
        if (idx >= 0) state.roadmapModules[idx] = action.payload.saved;
        state.lastRevalidation = action.payload.revalidated;
      })
      .addCase(fetchRoadmapWaitlistThunk.fulfilled, (state, action) => {
        state.roadmapWaitlist = action.payload;
      })
      .addCase(updateWaitlistStatusThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        const idx = state.roadmapWaitlist.findIndex((w) => w.id === action.payload?.id);
        if (idx >= 0) state.roadmapWaitlist[idx] = action.payload;
      })
      .addCase(fetchContentCmsThunk.fulfilled, (state, action) => {
        state.faqs = action.payload.faqs;
        state.aboutTimeline = action.payload.timeline;
        state.aboutPillars = action.payload.pillars;
        state.teamMembers = action.payload.team;
      })
      .addCase(saveFaqItemThunk.fulfilled, (state, action) => {
        const idx = state.faqs.findIndex((f) => f.id === action.payload.id);
        if (idx >= 0) state.faqs[idx] = action.payload;
        else state.faqs.push(action.payload);
      })
      .addCase(deleteFaqItemThunk.fulfilled, (state, action) => {
        state.faqs = state.faqs.filter((f) => f.id !== action.payload);
      })
      .addCase(saveAboutTimelineThunk.fulfilled, (state, action) => {
        const idx = state.aboutTimeline.findIndex((t) => t.id === action.payload.id);
        if (idx >= 0) state.aboutTimeline[idx] = action.payload;
        else state.aboutTimeline.push(action.payload);
      })
      .addCase(saveTeamMemberThunk.fulfilled, (state, action) => {
        const idx = state.teamMembers.findIndex((m) => m.id === action.payload.id);
        if (idx >= 0) state.teamMembers[idx] = action.payload;
        else state.teamMembers.push(action.payload);
      })
      .addCase(fetchLegalDocumentsThunk.fulfilled, (state, action) => {
        state.legalDocs = action.payload;
      })
      .addCase(saveLegalDocumentVersionThunk.fulfilled, (state, action) => {
        if (action.payload.revalidated) state.lastRevalidation = action.payload.revalidated;
      })
      .addCase(fetchPartnerReferralsThunk.fulfilled, (state, action) => {
        state.partnerReferrals = action.payload;
      })
      .addCase(upsertPartnerReferralThunk.fulfilled, (state, action) => {
        const idx = state.partnerReferrals.findIndex((p) => p.id === action.payload.id);
        if (idx >= 0) state.partnerReferrals[idx] = action.payload;
        else state.partnerReferrals.unshift(action.payload);
      })
      .addCase(fetchDeletionRequestsThunk.fulfilled, (state, action) => {
        state.deletionRequests = action.payload;
      })
      .addCase(updateDeletionRequestThunk.fulfilled, (state, action) => {
        if (!action.payload) return;
        const idx = state.deletionRequests.findIndex((d) => d.id === action.payload?.id);
        if (idx >= 0) state.deletionRequests[idx] = action.payload;
      })
      .addCase(fetchSeoAndMediaThunk.fulfilled, (state, action) => {
        state.seoOverrides = action.payload.seoOverrides;
        state.urlRedirects = action.payload.redirects;
        state.mediaAssets = action.payload.mediaAssets;
      })
      .addCase(saveSeoOverrideThunk.fulfilled, (state, action) => {
        const idx = state.seoOverrides.findIndex((s) => s.id === action.payload.saved.id);
        if (idx >= 0) state.seoOverrides[idx] = action.payload.saved;
        else state.seoOverrides.unshift(action.payload.saved);
        state.lastRevalidation = action.payload.revalidated;
      })
      .addCase(saveUrlRedirectThunk.fulfilled, (state, action) => {
        const idx = state.urlRedirects.findIndex((r) => r.id === action.payload.id);
        if (idx >= 0) state.urlRedirects[idx] = action.payload;
        else state.urlRedirects.unshift(action.payload);
      })
      .addCase(deleteUrlRedirectThunk.fulfilled, (state, action) => {
        state.urlRedirects = state.urlRedirects.filter((r) => r.id !== action.payload);
      })
      .addCase(addMediaAssetThunk.fulfilled, (state, action) => {
        state.mediaAssets.unshift(action.payload);
      });
  },
});

export default superAdminSlice.reducer;
