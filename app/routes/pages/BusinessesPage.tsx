import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  MoreVertical,
  Plus,
  Search,
  Sparkles,
  Store,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { superAdminApi } from '../../../src/api/superAdminApi';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  extendTrialThunk,
  fetchTenantDetailThunk,
  fetchTenantsThunk,
  grantAiQuotaThunk,
  overrideSubscriptionThunk,
  submitWhiteGloveImportThunk,
  suspendTenantThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/Toast';
import Select from '../../../src/components/ui/Select';
import Tabs from '../../../src/components/ui/Tabs';
import { DropdownMenu } from '../../../src/components/ui/DropdownMenu';
import type { PlanId, TenantStatus } from '../../../src/types/superAdmin';

type SmartFilter = 'all' | 'expiring_48h' | 'zero_products' | 'free_limit_reached';
type DetailTab = 'overview' | 'billing' | 'ai' | 'usage' | 'actions';

const MENU_BASE_URL = 'https://menu.mot7km.store';

const BusinessesPage = () => {
  const { id: tenantIdParam } = useParams<{ id?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const dispatch = useAppDispatch();
  const tenants = useAppSelector((state) => state.superAdmin.tenants);
  const detail = useAppSelector((state) => state.superAdmin.tenantDetail);

  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<PlanId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<TenantStatus | 'all'>('all');
  const [smartFilter, setSmartFilter] = useState<SmartFilter>(
    (searchParams.get('filter') as SmartFilter) || 'all'
  );
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  // Action states
  const [overridePlan, setOverridePlan] = useState<PlanId>('pro_brand');
  const [overrideDays, setOverrideDays] = useState(30);
  const [overrideFounding, setOverrideFounding] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [suspendReason, setSuspendReason] = useState('');
  const [impersonateToken, setImpersonateToken] = useState<string | null>(null);

  useEffect(() => {
    if (tenantIdParam) {
      void dispatch(fetchTenantDetailThunk(tenantIdParam));
    } else {
      void dispatch(
        fetchTenantsThunk({
          search,
          planId: planFilter,
          status: statusFilter,
          filter: smartFilter,
        })
      );
    }
  }, [dispatch, tenantIdParam, search, planFilter, statusFilter, smartFilter]);

  const handleSmartFilter = (val: SmartFilter) => {
    setSmartFilter(val);
    if (val === 'all') {
      searchParams.delete('filter');
    } else {
      searchParams.set('filter', val);
    }
    setSearchParams(searchParams, { replace: true });
  };

  // ─── TENANT DETAIL 360° VIEW (/tenants/:id) ────────────────────────────────
  if (tenantIdParam && detail) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/tenants')}
              className="h-9 w-9 rounded-xl border border-border bg-surface flex items-center justify-center hover:bg-surface-subtle cursor-pointer"
              aria-label="Back"
            >
              <BackIcon className="h-4 w-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-foreground">{detail.businessName}</h1>
                {detail.isFoundingMember && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    Founding 30%
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-surface-subtle text-foreground">
                  {detail.planId} · {detail.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {detail.ownerName} · {detail.ownerEmail} · {detail.ownerPhone}
              </p>
            </div>
          </div>

          <a
            href={`${MENU_BASE_URL}/${detail.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-bold text-primary hover:border-primary"
          >
            <span>menu.mot7km.store/{detail.slug}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            { key: 'overview', label: isAr ? '1. الملخص' : '1. Overview' },
            { key: 'billing', label: isAr ? '2. الاشتراك والفواتير' : '2. Billing & Trial' },
            { key: 'ai', label: isAr ? '3. سجل الـ AI' : '3. AI Imports' },
            { key: 'usage', label: isAr ? '4. النشاط والشكاوى' : '4. Usage & Reviews' },
            { key: 'actions', label: isAr ? '5. الإجراءات الحساسة' : '5. Admin Actions' },
          ]}
        />

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <span className="text-xs text-muted-foreground">{isAr ? 'الفروع' : 'Branches'}</span>
              <p className="text-xl font-black mt-1 tabular-nums">
                {detail.branchesUsed} / {detail.branchesLimit}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <span className="text-xs text-muted-foreground">{isAr ? 'الأصناف' : 'Products'}</span>
              <p className="text-xl font-black mt-1 tabular-nums">
                {detail.productsUsed} / {detail.productsLimit ?? '∞'}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <span className="text-xs text-muted-foreground">{isAr ? 'استيراد AI' : 'AI Imports'}</span>
              <p className="text-xl font-black mt-1 tabular-nums">
                {detail.aiImportsUsed} / {detail.aiImportsLimit}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <span className="text-xs text-muted-foreground">
                {isAr ? 'اكتمال الإعداد' : 'Setup Completion'}
              </span>
              <p className="text-xl font-black mt-1 tabular-nums">{detail.setupCompletionPercent}%</p>
            </div>
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border bg-surface p-4 space-y-4">
              <h3 className="text-sm font-bold">{isAr ? 'تمديد التجربة' : 'Extend Trial'}</h3>
              <div className="flex flex-wrap gap-2">
                {[7, 14].map((days) => (
                  <button
                    key={days}
                    type="button"
                    disabled={!can('extend_trial')}
                    onClick={async () => {
                      await dispatch(
                        extendTrialThunk({
                          tenantId: detail.tenantId,
                          days,
                          reason: `Extended +${days}d`,
                        })
                      );
                      showToast(isAr ? `تم تمديد التجربة +${days} يوم` : `Extended +${days} days`, 'success');
                    }}
                    className="px-3 py-2 rounded-xl border border-border bg-surface-subtle hover:border-primary text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    +{days} {isAr ? 'أيام' : 'Days'}
                  </button>
                ))}
              </div>

              {can('override_plan') && (
                <div className="pt-3 border-t border-border space-y-3">
                  <h3 className="text-sm font-bold">
                    {isAr ? 'ترقية / تعديل الباقة يدوياً' : 'Manual Plan Override'}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      value={overridePlan}
                      onChange={(val) => setOverridePlan(val as PlanId)}
                      options={[
                        { value: 'free', label: 'Free' },
                        { value: 'starter', label: 'Starter' },
                        { value: 'pro_brand', label: 'Pro Brand' },
                      ]}
                    />
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={overrideDays}
                      onChange={(e) => setOverrideDays(Number(e.target.value) || 30)}
                      className="rounded-xl border border-border bg-surface px-3 py-2 text-xs"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={overrideFounding}
                      onChange={(e) => setOverrideFounding(e.target.checked)}
                    />
                    <span>{isAr ? 'تفعيل وسم Founding Member (30%)' : 'Enable Founding Member (30%)'}</span>
                  </label>
                  <input
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder={isAr ? 'السبب (يسجل في Audit Log)...' : 'Reason (logged in Audit Log)...'}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(
                        overrideSubscriptionThunk({
                          tenantId: detail.tenantId,
                          planId: overridePlan,
                          durationDays: overrideDays,
                          isFoundingMember: overrideFounding,
                          reason: overrideReason || 'Manual override',
                        })
                      );
                      showToast(isAr ? 'تم تحديث الباقة' : 'Subscription updated', 'success');
                    }}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                  >
                    {isAr ? 'حفظ تعديل الباقة' : 'Apply Plan Override'}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
              <h3 className="text-sm font-bold">{isAr ? 'سجل طلبات الدفع' : 'Manual Payment History'}</h3>
              {detail.paymentHistory.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  {isAr ? 'لا توجد طلبات دفع سابقة' : 'No payment requests yet'}
                </p>
              ) : (
                <div className="space-y-2">
                  {detail.paymentHistory.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl border border-border text-xs flex justify-between">
                      <div>
                        <p className="font-bold">{p.requestCode} · {p.planId}</p>
                        <p className="text-muted-foreground">{p.senderReference}</p>
                      </div>
                      <div className="text-end">
                        <p className="font-bold">{p.expectedAmountEgp.toLocaleString()} EGP</p>
                        <p className="text-[11px] text-muted-foreground">{p.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="rounded-2xl border border-border bg-surface p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">
                {isAr ? 'استهلاك ومحاولات AI Menu Importer' : 'AI Menu Importer Jobs'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {can('manage_ai') && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(
                          grantAiQuotaThunk({
                            tenantId: detail.tenantId,
                            extraImports: 3,
                            reason: 'Support bonus +3',
                          })
                        );
                        showToast(isAr ? 'تم منح +3 محاولات AI' : 'Granted +3 AI imports', 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-bold hover:border-primary cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isAr ? '+3 محاولات AI' : '+3 AI Quota'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(
                          submitWhiteGloveImportThunk({
                            tenantId: detail.tenantId,
                            filesCount: 3,
                          })
                        );
                        showToast(
                          isAr ? 'تم إنشاء مهمة رفع منيو بالنيابة' : 'White-glove AI import queued',
                          'success'
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-primary text-primary-foreground px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isAr ? 'رفع منيو بالنيابة' : 'White-Glove Import'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
            {detail.aiJobs.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                {isAr ? 'لا توجد مهام AI لهذا المطعم' : 'No AI import jobs for this tenant'}
              </p>
            ) : (
              <div className="space-y-2">
                {detail.aiJobs.map((job) => (
                  <div key={job.id} className="p-3 rounded-xl border border-border text-xs flex justify-between">
                    <div>
                      <p className="font-bold flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        {job.id} · {job.status}
                      </p>
                      <p className="text-muted-foreground">
                        {job.sourceImagesCount} images · {job.extractedItemsCount} items
                      </p>
                    </div>
                    <div className="text-end font-mono">
                      <p>{job.tokensUsed.toLocaleString()} tok</p>
                      <p className="text-muted-foreground">{job.estimatedCostEgp} EGP</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'usage' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border bg-surface p-4 space-y-2">
              <h3 className="text-sm font-bold">{isAr ? 'إحصائيات المنيو' : 'Menu Engagement'}</h3>
              <p className="text-xs text-muted-foreground">
                {isAr ? 'إجمالي مسحات QR:' : 'Total QR Scans:'}{' '}
                <strong className="text-foreground">{detail.menuScansTotal.toLocaleString()}</strong>
              </p>
              <p className="text-xs text-muted-foreground">
                {isAr ? 'طلبات واتساب:' : 'WhatsApp Orders:'}{' '}
                <strong className="text-foreground">{detail.whatsappOrdersTotal.toLocaleString()}</strong>
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4 space-y-2">
              <h3 className="text-sm font-bold">
                {isAr ? `شكاوى 1–3★ (${detail.lowRatingComplaintsCount})` : `Low-Rating Feedback (${detail.lowRatingComplaintsCount})`}
              </h3>
              {detail.recentComplaints.length === 0 ? (
                <p className="text-xs text-muted-foreground">{isAr ? 'لا توجد شكاوى مسجلة' : 'No complaints'}</p>
              ) : (
                detail.recentComplaints.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-surface-subtle text-xs">
                    <span className="font-bold text-amber-500">{c.rating}★</span> — {c.comment}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'actions' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {can('impersonate_readonly') && (
              <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  <span>{isAr ? 'دخول قراءة فقط للدعم (View-as-Tenant)' : 'Read-Only Support Impersonation'}</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  {isAr
                    ? 'يصدر توكن قراءة فقط لمدة 15 دقيقة ويسجل في AdminAuditLogs (Owner فقط).'
                    : 'Issues a 15-minute ReadOnlySupport token logged in AdminAuditLogs (Owner only).'}
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await superAdminApi.impersonateReadOnly(detail.tenantId);
                    if (res) {
                      setImpersonateToken(res.token);
                      showToast(isAr ? 'تم إصدار جلسة قراءة فقط (15د)' : 'Read-only token issued (15m)', 'info');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'إصدار جلسة دعم قراءة فقط' : 'Generate Read-Only Session'}
                </button>
                {impersonateToken && (
                  <p className="text-[11px] font-mono break-all bg-surface-subtle p-2 rounded-lg">
                    {impersonateToken}
                  </p>
                )}
              </div>
            )}

            {can('suspend_tenant') && (
              <div className="rounded-2xl border border-rose-500/30 bg-surface p-4 space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 text-rose-600 dark:text-rose-400">
                  <Ban className="h-4 w-4" />
                  <span>
                    {detail.status === 'suspended'
                      ? isAr
                        ? 'إعادة تفعيل المطعم'
                        : 'Reactivate Tenant'
                      : isAr
                        ? 'إيقاف مؤقت للمطعم (Suspend)'
                        : 'Suspend Tenant'}
                  </span>
                </h3>
                <input
                  type="text"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder={isAr ? 'السبب الذي يظهر عند فتح المنيو...' : 'Reason shown when opening menu...'}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const nextSuspended = detail.status !== 'suspended';
                    await dispatch(
                      suspendTenantThunk({
                        tenantId: detail.tenantId,
                        isSuspended: nextSuspended,
                        reason: suspendReason || 'Policy review',
                      })
                    );
                    showToast(
                      nextSuspended
                        ? isAr
                          ? 'تم إيقاف المطعم مؤقتاً'
                          : 'Tenant suspended'
                        : isAr
                          ? 'تمت إعادة تفعيل المطعم'
                          : 'Tenant reactivated',
                      'info'
                    );
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer ${
                    detail.status === 'suspended'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {detail.status === 'suspended' ? (
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isAr ? 'إعادة التفعيل' : 'Reactivate'}
                    </span>
                  ) : isAr ? (
                    'تأكيد الإيقاف'
                  ) : (
                    'Confirm Suspend'
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ─── TENANTS DIRECTORY (/tenants) ─────────────────────────────────────────
  return (
    <div className="space-y-4">
      <PageHeader
        title={isAr ? 'دليل المطاعم والمشتركين (360°)' : 'Tenants 360° Directory'}
        subtitle={
          isAr
            ? 'بحث فوري وفلاتر جاهزة لمتابعة التجارب والترقيات'
            : 'Instant search and actionable lifecycle filters'
        }
        icon={Store}
        iconVariant="primary"
        badges={[{ text: `${tenants.length} ${isAr ? 'مطعم' : 'tenants'}`, variant: 'primary' }]}
      />

      {/* Smart 1-Click Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', en: 'All Tenants', ar: 'الكل' },
            { id: 'expiring_48h', en: 'Expiring ≤ 48h', ar: 'تنتهي خلال 48 ساعة' },
            { id: 'zero_products', en: '0 Products (Onboarding)', ar: '0 منتجات (يحتاج متابعة)' },
            { id: 'free_limit_reached', en: 'Free Limit Reached (20+)', ar: 'وصل لحد Free (جاهز للترقية)' },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => handleSmartFilter(pill.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              smartFilter === pill.id
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-surface border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {isAr ? pill.ar : pill.en}
          </button>
        ))}
      </div>

      {/* Search + Plan/Status Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-56">
          <Search className="h-4 w-4 text-muted-foreground absolute top-2.5 inset-s-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAr ? 'بحث بالاسم، slug، الإيميل، الموبايل، أو TenantId...' : 'Search name, slug, email, phone, ID...'
            }
            className="w-full rounded-xl border border-border bg-surface ps-9 pe-3 py-2 text-xs outline-none focus:border-primary"
          />
        </div>
        <Select
          value={planFilter}
          onChange={(val) => setPlanFilter(val as PlanId | 'all')}
          className="w-40"
          options={[
            { value: 'all', label: isAr ? 'كل الباقات' : 'All Plans' },
            { value: 'free', label: 'Free' },
            { value: 'starter', label: 'Starter' },
            { value: 'pro_brand', label: 'Pro Brand' },
          ]}
        />
        <Select
          value={statusFilter}
          onChange={(val) => setStatusFilter(val as TenantStatus | 'all')}
          className="w-40"
          options={[
            { value: 'all', label: isAr ? 'كل الحالات' : 'All Statuses' },
            { value: 'trialing', label: 'Trialing' },
            { value: 'active', label: 'Active' },
            { value: 'expired', label: 'Expired' },
            { value: 'suspended', label: 'Suspended' },
          ]}
        />
      </div>

      {/* Tenants Table */}
      <div className="rounded-2xl border border-border bg-surface overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead className="border-b border-border bg-surface-subtle/50 text-muted-foreground">
            <tr>
              <th className="p-3 text-start font-semibold">{isAr ? 'المطعم' : 'Tenant'}</th>
              <th className="p-3 text-start font-semibold">{isAr ? 'المالك' : 'Owner'}</th>
              <th className="p-3 text-start font-semibold">{isAr ? 'الباقة / الحالة' : 'Plan / Status'}</th>
              <th className="p-3 text-start font-semibold">{isAr ? 'الاستهلاك' : 'Usage'}</th>
              <th className="p-3 text-start font-semibold">{isAr ? 'الإعداد' : 'Setup'}</th>
              <th className="p-3 text-end font-semibold">{isAr ? 'فتح' : 'Open'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {tenants.map((t) => (
              <tr key={t.tenantId} className="hover:bg-surface-subtle/40">
                <td className="p-3">
                  <Link to={`/tenants/${t.tenantId}`} className="font-bold text-foreground hover:text-primary">
                    {t.businessName}
                  </Link>
                  <p className="text-[11px] text-muted-foreground">/{t.slug} · {t.city}</p>
                </td>
                <td className="p-3">
                  <p className="font-medium text-foreground">{t.ownerName}</p>
                  <p className="text-[11px] text-muted-foreground" dir="ltr">{t.ownerPhone}</p>
                </td>
                <td className="p-3">
                  <span className="font-bold">{t.planId}</span> ·{' '}
                  <span className="text-muted-foreground">{t.status}</span>
                </td>
                <td className="p-3 tabular-nums text-muted-foreground">
                  {t.branchesUsed}/{t.branchesLimit} {isAr ? 'فرع' : 'br'} · {t.productsUsed}/{t.productsLimit ?? '∞'}{' '}
                  {isAr ? 'صنف' : 'items'}
                </td>
                <td className="p-3 tabular-nums">{t.setupCompletionPercent}%</td>
                <td className="p-3 text-end">
                  <DropdownMenu
                    trigger={
                      <button
                        type="button"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface hover:bg-surface-subtle cursor-pointer"
                        aria-label="Actions"
                      >
                        <MoreVertical className="h-4 w-4 text-muted-foreground" />
                      </button>
                    }
                    items={[
                      {
                        id: 'view',
                        label: isAr ? 'فتح ملف المطعم 360°' : 'Open 360° View',
                        icon: <Eye className="h-3.5 w-3.5" />,
                        onClick: () => navigate(`/tenants/${t.tenantId}`),
                      },
                      {
                        id: 'extend',
                        label: isAr ? 'تمديد التجربة +7 أيام' : 'Extend Trial +7d',
                        icon: <Clock className="h-3.5 w-3.5" />,
                        disabled: !can('extend_trial'),
                        onClick: async () => {
                          await dispatch(
                            extendTrialThunk({
                              tenantId: t.tenantId,
                              days: 7,
                              reason: 'Quick +7d extension',
                            })
                          );
                          showToast(isAr ? 'تم تمديد التجربة +7 أيام' : 'Extended +7 days', 'success');
                        },
                      },
                      {
                        id: 'menu',
                        label: isAr ? 'فتح المنيو العام' : 'Open Public Menu',
                        icon: <ExternalLink className="h-3.5 w-3.5" />,
                        onClick: () => window.open(`${MENU_BASE_URL}/${t.slug}`, '_blank', 'noopener,noreferrer'),
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BusinessesPage;
