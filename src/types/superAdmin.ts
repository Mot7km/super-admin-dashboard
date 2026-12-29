export type AdminRole = 'Owner' | 'FinanceOps' | 'SupportOnboarding' | 'Analyst';

export type PlanId = 'free' | 'starter' | 'pro_brand';
export type BillingCycle = 'monthly' | 'annual';
export type TenantStatus = 'trialing' | 'active' | 'expired' | 'suspended';
export type PaymentRequestStatus = 'pending_verification' | 'approved' | 'rejected';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  twoFactorEnabled: boolean;
  lastLoginAt?: string;
}

export interface OverviewKpis {
  pendingPaymentsCount: number;
  pendingPaymentsAmountEgp: number;
  oldestPendingMinutes: number;
  mrrEgp: number;
  arrEgp: number;
  trialToPaidRate: number;
  tenantsBreakdown: {
    free: number;
    trialing: number;
    starter: number;
    proBrand: number;
    expired: number;
    suspended: number;
  };
  trialsExpiringIn48h: number;
  aiUsageToday: {
    jobsCount: number;
    estimatedCostEgp: number;
  };
  aiUsageMonth: {
    jobsCount: number;
    estimatedCostEgp: number;
  };
}

export interface ManualPaymentRequest {
  id: string;
  requestCode: string;
  tenantId: string;
  businessName: string;
  slug: string;
  city: string;
  ownerName: string;
  ownerPhone: string;
  planId: Exclude<PlanId, 'free'>;
  billingCycle: BillingCycle;
  extraBranchesCount: number;
  expectedAmountEgp: number;
  senderReference: string;
  receiptSignedUrl: string;
  receiptExpiresAt: string;
  status: PaymentRequestStatus;
  promoCode?: string | null;
  isFoundingMemberEligible: boolean;
  appliedDiscountPercent?: number;
  adminNote?: string | null;
  createdAt: string;
  waitingMinutes: number;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
}

export interface TenantSummary {
  tenantId: string;
  businessName: string;
  slug: string;
  city: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  planId: PlanId;
  status: TenantStatus;
  isFoundingMember: boolean;
  setupCompletionPercent: number;
  branchesUsed: number;
  branchesLimit: number;
  productsUsed: number;
  productsLimit: number | null; // null = unlimited
  aiImportsUsed: number;
  aiImportsLimit: number;
  menuScansTotal: number;
  whatsappOrdersTotal: number;
  trialEndsAt?: string | null;
  subscriptionEndsAt?: string | null;
  lastActiveAt: string;
  createdAt: string;
  suspendedReason?: string | null;
}

export interface TenantDetail extends TenantSummary {
  paymentHistory: ManualPaymentRequest[];
  aiJobs: AiImportJob[];
  lowRatingComplaintsCount: number;
  recentComplaints: Array<{
    id: string;
    rating: number;
    comment: string;
    customerName?: string;
    createdAt: string;
  }>;
}

export interface SubscriptionPlanConfig {
  planId: PlanId;
  nameEn: string;
  nameAr: string;
  monthlyPriceEgp: number;
  annualPriceEgp: number;
  maxBranches: number;
  maxProducts: number | null;
  aiImportsPerMonth: number;
  whatsappOrdering: boolean;
  removeBranding: boolean;
  customDomainOrTheme: boolean;
  reviewBoost: boolean;
}

export interface PromoCodeItem {
  id: string;
  code: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface PaymentGatewayConfig {
  instaPayNumber: string;
  supportWhatsapp: string;
  activationSlaMinutes: number;
  activationSlaTextEn: string;
  activationSlaTextAr: string;
}

export type AiImportStatus = 'pending' | 'processing' | 'ready' | 'committed' | 'failed';

export interface AiImportJob {
  id: string;
  tenantId: string;
  businessName: string;
  status: AiImportStatus;
  sourceImagesCount: number;
  sourceImageUrls: string[];
  extractedItemsCount: number;
  tokensUsed: number;
  estimatedCostEgp: number;
  errorMessage?: string | null;
  extractedPreviewJson?: string | null;
  createdAt: string;
}

export interface GrowthFunnelData {
  signedUp: number;
  profileCompleted: number;
  addedTenPlusItems: number;
  qrPublished: number;
  convertedToPaid: number;
  whatsappOrdersTotal: number;
  estimatedCommissionSavedEgp: number;
}

export interface ReferralLeaderItem {
  tenantId: string;
  businessName: string;
  slug: string;
  planId: PlanId;
  clicks: number;
  signups: number;
  paidConversions: number;
  kFactor: number;
  rewardGrantedMonths: number;
}

export interface SupportTicketItem {
  id: string;
  tenantId: string;
  businessName: string;
  ownerPhone: string;
  type: 'help_support' | 'content_report';
  subject: string;
  message: string;
  status: 'open' | 'resolved' | 'escalated';
  createdAt: string;
}

export interface BroadcastHistoryItem {
  id: string;
  title: string;
  body: string;
  targetSegment: 'all' | 'expired_trial' | 'free' | 'starter' | 'pro_brand';
  recipientsCount: number;
  sentAt: string;
  sentBy: string;
}

export interface AuditLogEntry {
  id: string;
  adminUserId: string;
  adminName: string;
  adminRole: AdminRole;
  action: string;
  targetType: string;
  targetId: string;
  tenantId?: string | null;
  beforeJson?: string | null;
  afterJson?: string | null;
  note?: string | null;
  ipAddress: string;
  createdAt: string;
}

export interface AdminTeamMember {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  twoFactorEnabled: boolean;
  isActive: boolean;
  lastLoginAt?: string | null;
}

export interface SystemHealthStatus {
  apiStatus: 'healthy' | 'degraded' | 'down';
  apiLatencyMs: number;
  hangfireQueuePending: number;
  hangfireFailedJobs: number;
  supabaseStorageUsedMb: number;
  supabaseStorageQuotaMb: number;
  menuImportsTempFilesCount: number;
  sentryUrl: string;
}
