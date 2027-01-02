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
  eyebrow?: string;
  badgeAr?: string;
  badgeEn?: string;
  taglineAr?: string;
  taglineEn?: string;
  foundingMonthlyEgp?: number;
  branchesLabelAr?: string;
  branchesLabelEn?: string;
  diffPerDayEgp?: number;
  highlight?: boolean;
  featuresAr?: string[];
  featuresEn?: string[];
  multiBranchThreshold?: number;
  sortOrder?: number;
  isActive?: boolean;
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

export type ExpenseCategory =
  | 'ai'
  | 'infrastructure'
  | 'storage'
  | 'cdn_domain'
  | 'messaging_ops';

export interface MonthlyExpenseItem {
  id: string;
  category: ExpenseCategory;
  nameEn: string;
  nameAr: string;
  provider: string;
  monthlyCostEgp: number;
  monthlyCostUsd: number;
  billingCycle: 'monthly' | 'usage_based' | 'annual_amortized';
  usageSummaryEn: string;
  usageSummaryAr: string;
  details: Array<{ labelEn: string; labelAr: string; value: string }>;
  lastUpdatedAt: string;
}

export interface MonthlyCostsSummary {
  monthLabel: string;
  totalEgp: number;
  totalUsd: number;
  aiCostEgp: number;
  items: MonthlyExpenseItem[];
}

export type SystemLogLevel = 'info' | 'warn' | 'error';
export type SystemLogSource = 'api' | 'webhook' | 'intake' | 'ai' | 'auth' | 'job';

export interface SystemLogEntry {
  id: string;
  level: SystemLogLevel;
  source: SystemLogSource;
  event: string;
  message: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  ipAddress?: string;
  createdAt: string;
}

// ============================================================================
// Mot7km Website CMS & Ops — Phase 1 MVP Domain Contracts
// ============================================================================

export interface WebsiteBrandSettings {
  whatsappNumber: string;
  whatsappDisplay: string;
  instaPayNumber: string;
  activationWindowAr: string;
  activationWindowEn: string;
  supportEmail: string;
  privacyEmail: string;
  legalEmail: string;
  socials: {
    facebook: string;
    instagram: string;
    tiktok: string;
    linkedin: string;
  };
  trialDays: number;
  announcementBanner: {
    enabled: boolean;
    badgeType: 'gold' | 'sky';
    textAr: string;
    textEn: string;
    ctaHref: string;
  };
  whatsappTemplates: {
    heroTrial: string;
    pricingPro: string;
    founding30: string;
    demoPreview: string;
    contactGeneral: string;
  };
  maintenanceBanner: {
    enabled: boolean;
    messageAr: string;
    messageEn: string;
  };
  revalidateWebhookUrl: string;
  updatedAt: string;
}

export interface CohortCampaign {
  id: string;
  code: string;
  maxSpots: number;
  claimedSpots: number;
  discountPct: number;
  isActive: boolean;
  expiresAt?: string | null;
  updatedAt: string;
}

export type PricingMatrixGroupKey = 'menu_ai' | 'brand_growth' | 'ops_support';
export type PricingMatrixCell = boolean | { ar: string; en: string };

export interface PricingMatrixRow {
  id: string;
  groupKey: PricingMatrixGroupKey;
  labelAr: string;
  labelEn: string;
  free: PricingMatrixCell;
  starter: PricingMatrixCell;
  proBrand: PricingMatrixCell;
  sortOrder: number;
}

export interface RoiCalculatorSettings {
  defaultCommissionPct: number;
  ticketPresets: number[];
  reprintAnnualCostEgp: number;
}

export type BlogCategory = 'launch' | 'growth' | 'pricing' | 'operations' | 'tips';
export type BlogArticleStatus = 'draft' | 'scheduled' | 'published' | 'archived';

export interface BlogSection {
  id: string;
  anchorId: string;
  headingAr: string;
  headingEn: string;
  paragraphsAr: string[];
  paragraphsEn: string[];
  calloutAr?: string;
  calloutEn?: string;
  sortOrder: number;
}

export interface BlogArticle {
  id: string;
  slug: string;
  category: BlogCategory;
  status: BlogArticleStatus;
  isFeatured: boolean;
  publishedAt?: string | null;
  updatedAt: string;
  readMin: number;
  coverWebpUrl: string;
  ogImageUrl: string;
  ogWidth: number;
  ogHeight: number;
  titleAr: string;
  titleEn: string;
  excerptAr: string;
  excerptEn: string;
  takeawaysAr: string[];
  takeawaysEn: string[];
  keywordsAr: string[];
  keywordsEn: string[];
  sections: BlogSection[];
  relatedSlugs: string[];
}

export interface UrlRedirect {
  id: string;
  sourcePath: string;
  destinationPath: string;
  statusCode: 301 | 302;
  isActive: boolean;
  createdAt: string;
}

export type WebsiteLeadStage = 'new' | 'preview_built' | 'trial_14d' | 'paid' | 'lost';
export type LeadSourcePage = '/contact' | '/demo#custom-preview' | '/pricing';

export interface WebsiteLead {
  id: string;
  venueName: string;
  phone: string;
  industry: string;
  branchesCount: number;
  sourcePage: LeadSourcePage;
  brandColorHex?: string;
  selectedPlan?: string;
  refCode?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  stage: WebsiteLeadStage;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RevalidatePayload {
  tags: string[];
  paths?: string[];
}

export interface RevalidateResult {
  revalidated: boolean;
  tags: string[];
  paths: string[];
  timestamp: string;
  targetUrl: string;
}

export interface BrandLintIssue {
  severity: 'error' | 'warning';
  field: string;
  messageAr: string;
  messageEn: string;
}

// ============================================================================
// Mot7km Website CMS & Ops — Phase 2 & 3 Domain Contracts (Modules 3, 5, 6, 7, 8w, 9, 10 & SEO/Media)
// ============================================================================

export interface DemoTemplate {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  sampleBrandAr: string;
  sampleBrandEn: string;
  layoutAr: string;
  layoutEn: string;
  descAr: string;
  descEn: string;
  imageUrl: string;
  liveUrl: string;
  accentHex: string;
  accentRgb: string;
  isFeaturedOnHome: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface SimulatorVenueType {
  id: string;
  nameAr: string;
  nameEn: string;
  sampleItemsAr: string[];
  sampleItemsEn: string[];
}

export interface SimulatorBrandColor {
  id: string;
  name: string;
  hex: string;
  rgb: string;
}

export interface DemoSimulatorPresets {
  venueTypes: SimulatorVenueType[];
  brandColors: SimulatorBrandColor[];
  ownerViewAssets: string[];
}

export interface ProductFeatureItem {
  id: string;
  key: string;
  category: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  bulletsAr: string[];
  bulletsEn: string[];
  assetWebpUrl: string;
  interactiveWidgetType: string;
  sortOrder: number;
  isVisible: boolean;
}

export type RoadmapModuleKey = 'pos' | 'staff_ops' | 'kds' | 'inventory';
export type RoadmapModuleStatus = 'coming_soon' | 'private_beta' | 'live';

export interface RoadmapOsModule {
  id: string;
  moduleKey: RoadmapModuleKey;
  titleAr: string;
  titleEn: string;
  status: RoadmapModuleStatus;
  etaLabelAr: string;
  etaLabelEn: string;
  teaserDescAr: string;
  teaserDescEn: string;
  waitlistEnabled: boolean;
  internalWaitlistCount: number;
}

export interface RoadmapWaitlistEntry {
  id: string;
  moduleKey: RoadmapModuleKey;
  venueName: string;
  phone: string;
  email: string;
  refCode?: string | null;
  status: 'waiting' | 'invited_beta' | 'activated';
  createdAt: string;
}

export type FaqScope = 'home' | 'pricing' | 'both';

export interface FaqItem {
  id: string;
  scope: FaqScope;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface AboutTimelineItem {
  id: string;
  stageLabelAr: string;
  stageLabelEn: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  sortOrder: number;
}

export interface AboutPillarItem {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  iconKey: string;
  sortOrder: number;
}

export interface TeamMemberItem {
  id: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  pillarAr: string;
  pillarEn: string;
  bioAr: string;
  bioEn: string;
  email: string;
  sortOrder: number;
  isVisible: boolean;
}

export type LegalDocKey = 'privacy' | 'terms' | 'usage';

export interface LegalSummaryCard {
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}

export interface LegalClause {
  id: string;
  anchorId: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}

export interface LegalDocumentVersion {
  id: string;
  docKey: LegalDocKey;
  version: string;
  status: 'draft' | 'published';
  lastUpdatedAt: string;
  publishedAt?: string | null;
  changeNote: string;
  summaryCards: LegalSummaryCard[];
  clauses: LegalClause[];
}

export interface PartnerReferralCode {
  id: string;
  code: string;
  partnerName: string;
  commissionPercent: number;
  rewardPerConversionEgp: number;
  isActive: boolean;
  visitsCount: number;
  demoOpensCount: number;
  leadsCount: number;
  paidCount: number;
  createdAt: string;
}

export type DeletionChannel = 'web_form' | 'whatsapp' | 'email';
export type DeletionStatus = 'pending' | 'in_progress' | 'completed' | 'rejected';

export interface DeletionChecklist {
  ownershipVerified: boolean;
  activeSubscriptionChecked: boolean;
  dbRecordsPurged: boolean;
  storageAssetsPurged: boolean;
  confirmationSent: boolean;
}

export interface DeletionRequestItem {
  id: string;
  requestCode: string;
  restaurantName: string;
  contact: string;
  reasonCode: string;
  channel: DeletionChannel;
  status: DeletionStatus;
  submittedAt: string;
  dueAt: string;
  checklist: DeletionChecklist;
  completedAt?: string | null;
  notes?: string;
}

export interface SeoOverrideItem {
  id: string;
  routePath: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  ogImageUrl: string;
  noindex: boolean;
  jsonLdExtra: string;
  updatedAt: string;
}

export interface MediaAssetItem {
  id: string;
  filename: string;
  url: string;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  sizeKb: number;
  usageTag: 'template' | 'blog_cover' | 'og_image' | 'feature' | 'general';
  createdAt: string;
}

export type CustomOfferType =
  | 'percentage_discount'
  | 'fixed_price_override'
  | 'bonus_months'
  | 'extra_ai_quota';

export interface CustomOfferItem {
  id: string;
  titleEn: string;
  titleAr: string;
  offerType: CustomOfferType;
  value: number;
  targetPlanId: 'all' | 'starter' | 'pro_brand';
  targetScope: 'all_tenants' | 'selected_tenants';
  targetTenantIds: string[];
  expiresAt: string;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

export type SocialPlatform = 'facebook' | 'instagram' | 'tiktok' | 'linkedin' | 'x';
export type SocialPostStatus = 'draft' | 'scheduled' | 'published' | 'failed';

export interface SocialChannelConfig {
  platform: SocialPlatform;
  label: string;
  handle: string;
  profileUrl: string;
  isConnected: boolean;
  followersCount: number;
  lastSyncedAt: string;
}

export interface SocialPostItem {
  id: string;
  title: string;
  captionAr: string;
  captionEn: string;
  mediaUrl: string;
  hashtags: string;
  ctaUrl: string;
  platforms: SocialPlatform[];
  platformOverrides?: Partial<Record<SocialPlatform, string>>;
  status: SocialPostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
}
