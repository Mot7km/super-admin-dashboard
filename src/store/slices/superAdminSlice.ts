import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { superAdminApi } from '../../api/superAdminApi';
import { setDemoMode, setSidebarBadges, startLoading, stopLoading } from './uiSlice';
import type {
  AdminRole,
  AdminTeamMember,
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
  securityLoading: boolean;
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
  securityLoading: false,
};

export const fetchSidebarBadges = createAsyncThunk(
  'superAdmin/fetchSidebarBadges',
  async (_, { dispatch }) => {
    const [overview, aiJobs, tickets] = await Promise.all([
      superAdminApi.getOverview(),
      superAdminApi.getAiImports('failed'),
      superAdminApi.getSupportTickets(),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    dispatch(
      setSidebarBadges({
        pendingPayments: overview.pendingPaymentsCount,
        expiringTrials: overview.trialsExpiringIn48h,
        failedAi: aiJobs.length,
        openTickets: tickets.filter((t) => t.status === 'open').length,
      })
    );
  }
);

export const fetchOverviewData = createAsyncThunk(
  'superAdmin/fetchOverviewData',
  async (_, { dispatch }) => {
    const [overview, pendingPayments, expiringTenants] = await Promise.all([
      superAdminApi.getOverview(),
      superAdminApi.getPaymentRequests('pending_verification'),
      superAdminApi.getTenants({ filter: 'expiring_48h' }),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return { overview, pendingPayments, expiringTenants };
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
    const [auditLogs, admins, systemHealth] = await Promise.all([
      superAdminApi.getAuditLogs(),
      superAdminApi.getAdminTeam(),
      superAdminApi.getSystemHealth(),
    ]);
    dispatch(setDemoMode(superAdminApi.isDemoMode()));
    return { auditLogs, admins, systemHealth };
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
      })
      .addCase(fetchOverviewData.rejected, (state) => {
        state.overviewLoading = false;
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
      })
      .addCase(fetchSecurityDataThunk.rejected, (state) => {
        state.securityLoading = false;
      });
  },
});

export default superAdminSlice.reducer;
