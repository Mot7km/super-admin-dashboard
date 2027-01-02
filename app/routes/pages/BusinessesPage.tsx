import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  MessageCircle,
  MoreVertical,
  Plus,
  Search,
  Sparkles,
  Store,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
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
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import { DropdownMenu } from '../../../src/components/ui/DropdownMenu';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { PlanId, TenantStatus } from '../../../src/types/superAdmin';

type SmartFilter = 'all' | 'expiring_48h' | 'zero_products' | 'free_limit_reached';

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
    const waDigits = detail.ownerPhone.replace(/\D/g, '');
    return (
      <div className="space-y-5">
        {/* Top Tenant Identity Bar */}
        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/tenants')}
              className="h-9 w-9 rounded-lg border border-[rgba(255,255,255,0.10)] bg-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.08)] text-[#CBD5E1] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Back"
            >
              <BackIcon className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-[#F8FAFC] truncate">
                  {detail.businessName}
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/12 text-[#7DD3FC]">
                  {detail.planId} · {detail.status}
                </span>
                {detail.isFoundingMember && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3D98B]/14 text-[#F3D98B]">
                    Founding 30%
                  </span>
                )}
              </div>
              <p className="text-xs text-[#94A3B8] mt-0.5 truncate">
                {detail.ownerName} · {detail.city} ·{' '}
                <LtrNumber variant="mono">{detail.ownerEmail}</LtrNumber> ·{' '}
                <LtrNumber variant="mono">{detail.ownerPhone}</LtrNumber>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://wa.me/${waDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp-solid inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
            </a>
            <a
              href={`${MENU_BASE_URL}/${detail.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(255,255,255,0.10)] bg-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.08)] px-3 py-1.5 text-xs font-semibold text-[#7DD3FC] transition-colors"
            >
              <LtrNumber variant="mono">menu.mot7km.store/{detail.slug}</LtrNumber>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Row 1: 4 Dense KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
            <span className="text-xs font-medium text-[#94A3B8]">
              {isAr ? 'الفروع والأصناف' : 'Branches & Products'}
            </span>
            <p className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums mt-1.5">
              {detail.branchesUsed}/{detail.branchesLimit}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">
                · {detail.productsUsed}/{detail.productsLimit ?? '∞'} {isAr ? 'صنف' : 'items'}
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
            <span className="text-xs font-medium text-[#94A3B8]">
              {isAr ? 'استيراد المنيو بالـ AI' : 'AI Imports Quota'}
            </span>
            <p className="text-2xl font-extrabold text-[#7DD3FC] tabular-nums mt-1.5">
              {detail.aiImportsUsed} / {detail.aiImportsLimit}
            </p>
          </div>
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
            <span className="text-xs font-medium text-[#94A3B8]">
              {isAr ? 'التفاعل والطلبات' : 'Scans & WhatsApp Orders'}
            </span>
            <p className="text-2xl font-extrabold text-[#5EEAD4] tabular-nums mt-1.5">
              {detail.menuScansTotal.toLocaleString()}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">
                · {detail.whatsappOrdersTotal.toLocaleString()} {isAr ? 'طلب' : 'orders'}
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
            <span className="text-xs font-medium text-[#94A3B8]">
              {isAr ? 'الإعداد والشكاوى' : 'Setup & Feedback'}
            </span>
            <p className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums mt-1.5">
              {detail.setupCompletionPercent}%{' '}
              <span className="text-xs font-semibold text-[#FBBF24]">
                · {detail.lowRatingComplaintsCount} {isAr ? 'شكوى 1–3★' : '1–3★'}
              </span>
            </p>
          </div>
        </div>

        {/* Row 2: Full 360° Workspace (No Empty Inner Tabs) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left 7 cols: Subscription, Payment History & AI Jobs */}
          <div className="xl:col-span-7 space-y-4">
            {/* Subscription, Trial & Plan Override */}
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'الاشتراك وتمديد التجربة' : 'Subscription & Trial Control'}
                </h2>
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
                        showToast(
                          isAr ? `تم تمديد التجربة +${days} يوم` : `Extended +${days} days`,
                          'success'
                        );
                      }}
                      className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      +<LtrNumber variant="mono">{days}</LtrNumber> {isAr ? 'أيام' : 'Days'}
                    </button>
                  ))}
                </div>
              </div>

              {can('override_plan') && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#CBD5E1]">
                    {isAr ? 'ترقية / تعديل الباقة يدوياً' : 'Manual Plan Override'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
                      className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-xs num-mono tabular-nums text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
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
                      className="btn-primary px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      {isAr ? 'حفظ تعديل الباقة' : 'Apply Plan Override'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-medium text-[#F3D98B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={overrideFounding}
                        onChange={(e) => setOverrideFounding(e.target.checked)}
                        className="accent-[#D4AF37]"
                      />
                      <span>
                        {isAr ? 'تفعيل وسم Founding Member (30%)' : 'Enable Founding Member (30%)'}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder={
                        isAr ? 'السبب (يسجل في Audit Log)...' : 'Reason (logged in Audit Log)...'
                      }
                      className="flex-1 min-w-[200px] rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>
              )}

              {/* Payment History */}
              <div className="pt-3 border-t border-[rgba(255,255,255,0.08)]">
                <h3 className="text-xs font-bold text-[#CBD5E1] mb-1">
                  {isAr ? 'سجل طلبات الدفع (InstaPay)' : 'Manual Payment History'}
                </h3>
                {detail.paymentHistory.length === 0 ? (
                  <p className="text-xs text-[#94A3B8] py-4 text-center">
                    {isAr ? 'لا توجد طلبات دفع سابقة' : 'No payment requests yet'}
                  </p>
                ) : (
                  <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                    {detail.paymentHistory.map((p) => (
                      <div key={p.id} className="py-2.5 text-xs flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#F8FAFC] truncate">
                            <LtrNumber variant="mono" className="text-[#7DD3FC]">
                              {p.requestCode}
                            </LtrNumber>{' '}
                            · {p.planId} ({p.billingCycle})
                          </p>
                          <LtrNumber variant="mono" className="text-[11px] text-[#94A3B8]">
                            {p.senderReference}
                          </LtrNumber>
                        </div>
                        <div className="text-end shrink-0">
                          <p className="font-bold text-[#5EEAD4] tabular-nums">
                            {p.expectedAmountEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                          </p>
                          <p className="text-[11px] text-[#94A3B8]">{p.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* AI Menu Importer Jobs */}
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'استهلاك ومحاولات AI Menu Importer' : 'AI Menu Importer Jobs'}
                </h2>
                {can('manage_ai') && (
                  <div className="flex flex-wrap gap-2">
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
                      className="btn-secondary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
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
                      className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isAr ? 'رفع منيو بالنيابة' : 'White-Glove Import'}</span>
                    </button>
                  </div>
                )}
              </div>
              {detail.aiJobs.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-5 text-center">
                  {isAr ? 'لا توجد مهام AI لهذا المطعم' : 'No AI import jobs for this tenant'}
                </p>
              ) : (
                <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                  {detail.aiJobs.map((job) => (
                    <div key={job.id} className="py-2.5 text-xs flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                          <LtrNumber variant="mono">{job.id}</LtrNumber> · {job.status}
                        </p>
                        <p className="text-[11px] text-[#94A3B8] mt-0.5 tabular-nums">
                          {job.sourceImagesCount} images · {job.extractedItemsCount} items
                        </p>
                      </div>
                      <div className="text-end shrink-0 tabular-nums">
                        <span className="font-mono text-[#F8FAFC] block">
                          {job.tokensUsed.toLocaleString()} tok
                        </span>
                        <span className="font-mono text-[#5EEAD4]">{job.estimatedCostEgp} EGP</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 cols: Account Info, Feedback & Moderation Actions */}
          <div className="xl:col-span-5 space-y-4">
            {/* Account Metadata */}
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5">
              <div className="pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'بيانات الحساب والجدول الزمني' : 'Account Details & Timeline'}
                </h2>
              </div>
              <div className="divide-y divide-[rgba(255,255,255,0.06)] text-xs tabular-nums">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#94A3B8]">{isAr ? 'معرّف المطعم' : 'Tenant ID'}</span>
                  <LtrNumber variant="mono" className="text-[#CBD5E1]">{detail.tenantId}</LtrNumber>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#94A3B8]">{isAr ? 'تاريخ التسجيل' : 'Created At'}</span>
                  <LtrNumber variant="mono" className="text-[#F8FAFC]">
                    {new Date(detail.createdAt).toLocaleDateString()}
                  </LtrNumber>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#94A3B8]">{isAr ? 'آخر نشاط' : 'Last Active'}</span>
                  <LtrNumber variant="mono" className="text-[#F8FAFC]">
                    {new Date(detail.lastActiveAt).toLocaleString()}
                  </LtrNumber>
                </div>
                {(detail.trialEndsAt || detail.subscriptionEndsAt) && (
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[#94A3B8]">
                      {detail.trialEndsAt
                        ? isAr
                          ? 'نهاية التجربة'
                          : 'Trial Ends'
                        : isAr
                          ? 'نهاية الاشتراك'
                          : 'Period Ends'}
                    </span>
                    <LtrNumber variant="mono" className="text-[#FBBF24] font-semibold">
                      {new Date(detail.trialEndsAt ?? detail.subscriptionEndsAt ?? '').toLocaleDateString()}
                    </LtrNumber>
                  </div>
                )}
                {detail.suspendedReason && (
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#FDA4AF]">{isAr ? 'سبب الإيقاف' : 'Suspend Reason'}</span>
                    <span className="text-[#FDA4AF] text-end">{detail.suspendedReason}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Low-Rating Feedback */}
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5">
              <div className="pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr
                    ? `شكاوى وتقييمات 1–3★ (${detail.lowRatingComplaintsCount})`
                    : `Low-Rating Feedback (${detail.lowRatingComplaintsCount})`}
                </h2>
              </div>
              {detail.recentComplaints.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-5 text-center">
                  {isAr ? 'لا توجد شكاوى مسجلة' : 'No complaints recorded'}
                </p>
              ) : (
                <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                  {detail.recentComplaints.map((c) => (
                    <div key={c.id} className="py-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between text-[#94A3B8]">
                        <span className="font-bold text-[#FBBF24] tabular-nums">{c.rating}★</span>
                        <LtrNumber variant="mono" className="text-[11px]">
                          {new Date(c.createdAt).toLocaleDateString()}
                        </LtrNumber>
                      </div>
                      <p className="text-[#CBD5E1]">{c.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Support Impersonation & Suspension */}
            {can('impersonate_readonly') && (
              <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3">
                <div className="pb-2.5 border-b border-[rgba(255,255,255,0.08)] flex items-center gap-2">
                  <Eye className="h-4 w-4 text-[#38BDF8]" />
                  <h2 className="text-sm font-bold text-[#F8FAFC]">
                    {isAr
                      ? 'دخول قراءة فقط للدعم (View-as-Tenant)'
                      : 'Read-Only Support Impersonation'}
                  </h2>
                </div>
                <p className="text-xs text-[#94A3B8]">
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
                      showToast(
                        isAr ? 'تم إصدار جلسة قراءة فقط (15د)' : 'Read-only token issued (15m)',
                        'info'
                      );
                    }
                  }}
                  className="btn-primary px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'إصدار جلسة دعم قراءة فقط' : 'Generate Read-Only Session'}
                </button>
                {impersonateToken && (
                  <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-2.5 text-[11px] text-[#7DD3FC] break-all">
                    <LtrNumber variant="mono">{impersonateToken}</LtrNumber>
                  </div>
                )}
              </div>
            )}

            {can('suspend_tenant') && (
              <div className="rounded-xl border border-[#F43F5E]/30 bg-[#070D1D]/90 p-4 sm:p-5 space-y-3">
                <div className="pb-2.5 border-b border-[rgba(255,255,255,0.08)] flex items-center gap-2">
                  <Ban className="h-4 w-4 text-[#F43F5E]" />
                  <h2 className="text-sm font-bold text-[#FDA4AF]">
                    {detail.status === 'suspended'
                      ? isAr
                        ? 'إعادة تفعيل المطعم'
                        : 'Reactivate Tenant'
                      : isAr
                        ? 'إيقاف مؤقت للمطعم (Suspend)'
                        : 'Suspend Tenant'}
                  </h2>
                </div>
                <input
                  type="text"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder={
                    isAr ? 'السبب الذي يظهر عند فتح المنيو...' : 'Reason shown when opening menu...'
                  }
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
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
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    detail.status === 'suspended' ? 'btn-primary' : 'btn-danger'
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
        </div>
      </div>
    );
  }

  // ─── TENANTS DIRECTORY (/tenants) ─────────────────────────────────────────
  return (
    <div className="space-y-4">
      <PageHeader
        title={isAr ? 'المطاعم والمشتركين' : 'Tenants'}
        subtitle={
          isAr
            ? 'ابحث عن أي مطعم، راجع استهلاكه، مدّد التجربة، عدّل الباقة، أو أوقف الحساب مؤقتاً.'
            : 'Search restaurants, inspect usage, extend trials, change plans, or suspend an account.'
        }
        icon={Store}
        iconVariant="primary"
        badges={[{ text: `${tenants.length} ${isAr ? 'مطعم' : 'tenants'}`, variant: 'primary' }]}
      />

      {/* Smart 1-Click Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', en: 'All Tenants', ar: 'الكل' },
            { id: 'expiring_48h', en: 'Expiring ≤ 48h', ar: 'تنتهي خلال 48 ساعة' },
            { id: 'zero_products', en: '0 Products (Onboarding)', ar: '0 منتجات (يحتاج متابعة)' },
            {
              id: 'free_limit_reached',
              en: 'Free Limit Reached (20+)',
              ar: 'وصل لحد Free (جاهز للترقية)',
            },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => handleSmartFilter(pill.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              smartFilter === pill.id
                ? 'bg-[#38BDF8]/15 text-[#7DD3FC] border-[#38BDF8]/50'
                : 'bg-[#070D1D]/90 border-[rgba(255,255,255,0.09)] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[rgba(255,255,255,0.18)]'
            }`}
          >
            {isAr ? pill.ar : pill.en}
          </button>
        ))}
      </div>

      {/* Search + Plan/Status Filters */}
      <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-3 flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-56">
          <Search className="h-4 w-4 text-[#94A3B8] absolute top-2.5 inset-s-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAr
                ? 'بحث بالاسم، slug، الإيميل، الموبايل، أو TenantId...'
                : 'Search name, slug, email, phone, ID...'
            }
            className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-9 pe-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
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

      {/* Tenants Cards Grid */}
      {tenants.length === 0 ? (
        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-sm text-[#94A3B8]">
          {isAr ? 'لا توجد مطاعم مطابقة للبحث.' : 'No tenants match the current filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {tenants.map((t) => {
            const endDate = t.trialEndsAt ?? t.subscriptionEndsAt;
            const statusClass =
              t.status === 'active'
                ? 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                : t.status === 'trialing'
                  ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                  : 'bg-[#F43F5E]/15 text-[#FDA4AF]';

            return (
              <div
                key={t.tenantId}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/tenants/${t.tenantId}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/tenants/${t.tenantId}`);
                  }
                }}
                className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 transition-colors hover:border-[#38BDF8]/45 cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-bold text-[#F8FAFC] truncate">
                        {t.businessName}
                      </h3>
                      {t.isFoundingMember && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F3D98B]/14 text-[#F3D98B]">
                          {isAr ? 'مؤسس' : 'Founding'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5 truncate">
                      <LtrNumber variant="mono">/{t.slug}</LtrNumber> · {t.city}
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusClass}`}>
                      {t.status}
                    </span>
                    <DropdownMenu
                      trigger={
                        <button
                          type="button"
                          className="btn-secondary inline-flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer"
                          aria-label="Actions"
                        >
                          <MoreVertical className="h-3.5 w-3.5 text-[#94A3B8]" />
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
                            showToast(
                              isAr ? 'تم تمديد التجربة +7 أيام' : 'Extended +7 days',
                              'success'
                            );
                          },
                        },
                        {
                          id: 'menu',
                          label: isAr ? 'فتح المنيو العام' : 'Open Public Menu',
                          icon: <ExternalLink className="h-3.5 w-3.5" />,
                          onClick: () =>
                            window.open(`${MENU_BASE_URL}/${t.slug}`, '_blank', 'noopener,noreferrer'),
                        },
                      ]}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-[#CBD5E1]">
                  <span className="truncate font-medium">{t.ownerName}</span>
                  <LtrNumber variant="mono" className="text-[11px] text-[#94A3B8] shrink-0">
                    {t.ownerPhone}
                  </LtrNumber>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914] p-2.5 text-xs tabular-nums">
                  <div>
                    <p className="text-[10px] text-[#64748B]">{isAr ? 'الفروع' : 'Branches'}</p>
                    <LtrNumber variant="mono" className="font-semibold text-[#F8FAFC]">
                      {t.branchesUsed}/{t.branchesLimit}
                    </LtrNumber>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#64748B]">{isAr ? 'الأصناف' : 'Products'}</p>
                    <LtrNumber variant="mono" className="font-semibold text-[#F8FAFC]">
                      {t.productsUsed}/{t.productsLimit ?? '∞'}
                    </LtrNumber>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#64748B]">AI</p>
                    <LtrNumber variant="mono" className="font-semibold text-[#F8FAFC]">
                      {t.aiImportsUsed}/{t.aiImportsLimit}
                    </LtrNumber>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[rgba(255,255,255,0.06)] text-[11px]">
                  <span
                    className={`font-semibold ${
                      t.planId === 'pro_brand' ? 'text-[#F3D98B]' : 'text-[#CBD5E1]'
                    }`}
                  >
                    {t.planId}
                  </span>
                  <div className="flex items-center gap-2 text-[#94A3B8] tabular-nums">
                    {endDate && (
                      <span>
                        {t.trialEndsAt
                          ? isAr
                            ? 'تنتهي التجربة:'
                            : 'Trial:'
                          : isAr
                            ? 'ينتهي:'
                            : 'Ends:'}{' '}
                        <LtrNumber variant="mono">
                          {new Date(endDate).toLocaleDateString()}
                        </LtrNumber>
                      </span>
                    )}
                    <LtrNumber variant="mono" className="font-semibold text-[#5EEAD4]">
                      {t.setupCompletionPercent}%
                    </LtrNumber>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BusinessesPage;
