import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Clock,
  CreditCard,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from '../../../app/context/LanguageContext';
import { superAdminApi } from '../../../src/api/superAdminApi';
import type { ManualPaymentRequest, OverviewKpis, TenantSummary } from '../../../src/types/superAdmin';

const HomePage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [overview, setOverview] = useState<OverviewKpis | null>(null);
  const [pendingPayments, setPendingPayments] = useState<ManualPaymentRequest[]>([]);
  const [expiringTenants, setExpiringTenants] = useState<TenantSummary[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [ov, payments, expiring] = await Promise.all([
        superAdminApi.getOverview(),
        superAdminApi.getPaymentRequests('pending_verification'),
        superAdminApi.getTenants({ filter: 'expiring_48h' }),
      ]);
      if (!active) return;
      setOverview(ov);
      setPendingPayments(payments.slice(0, 5));
      setExpiringTenants(expiring.slice(0, 5));
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (!overview) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-surface border border-border" />
          ))}
        </div>
      </div>
    );
  }

  const hasOverduePending = overview.oldestPendingMinutes > 30;
  const totalTenants =
    overview.tenantsBreakdown.free +
    overview.tenantsBreakdown.trialing +
    overview.tenantsBreakdown.starter +
    overview.tenantsBreakdown.proBrand +
    overview.tenantsBreakdown.expired +
    overview.tenantsBreakdown.suspended;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          {isAr ? 'نظرة عامة تنفيذية' : 'Executive SaaS Overview'}
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {isAr
            ? 'متابعة طلبات InstaPay المعلّقة، الإيرادات الشهرية، وتجارب المطاعم'
            : 'Real-time InstaPay queue, MRR/ARR, trial expirations, and AI unit economics'}
        </p>
      </div>

      {/* 4 Clickable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* 1. Pending InstaPay */}
        <button
          type="button"
          onClick={() => navigate('/payments')}
          className={`text-start rounded-2xl border p-4 bg-surface transition-colors hover:border-primary cursor-pointer ${
            hasOverduePending ? 'border-rose-500/50 bg-rose-500/5' : 'border-border'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              {isAr ? 'طلبات InstaPay المعلّقة' : 'Pending InstaPay'}
            </span>
            <CreditCard className={`h-4 w-4 ${hasOverduePending ? 'text-rose-500' : 'text-primary'}`} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-foreground tabular-nums">
              {overview.pendingPaymentsCount}
            </span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {overview.pendingPaymentsAmountEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px]">
            {hasOverduePending ? (
              <span className="inline-flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                {isAr
                  ? `أقدم طلب منذ ${overview.oldestPendingMinutes} دقيقة (> 30د)`
                  : `Oldest waiting ${overview.oldestPendingMinutes}m (> 30m SLA)`}
              </span>
            ) : (
              <span className="text-muted-foreground">
                {isAr ? 'ضمن SLA (≤ 30 دقيقة)' : 'Within 30m SLA'}
              </span>
            )}
          </div>
        </button>

        {/* 2. MRR & ARR */}
        <button
          type="button"
          onClick={() => navigate('/plans')}
          className="text-start rounded-2xl border border-border p-4 bg-surface transition-colors hover:border-primary cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              {isAr ? 'الإيراد الشهري (MRR)' : 'Actual MRR / ARR'}
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-foreground tabular-nums">
            {overview.mrrEgp.toLocaleString()}{' '}
            <span className="text-xs font-bold text-muted-foreground">{isAr ? 'ج.م/شهر' : 'EGP/mo'}</span>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground tabular-nums">
            ARR: {overview.arrEgp.toLocaleString()} {isAr ? 'ج.م/سنة' : 'EGP/yr'}
          </p>
        </button>

        {/* 3. Active vs Trialing + 48h Expiry */}
        <button
          type="button"
          onClick={() => navigate('/tenants?filter=expiring_48h')}
          className="text-start rounded-2xl border border-border p-4 bg-surface transition-colors hover:border-primary cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              {isAr ? `المطاعم (${totalTenants})` : `Tenants (${totalTenants})`}
            </span>
            <Store className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              Pro {overview.tenantsBreakdown.proBrand}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
              Starter {overview.tenantsBreakdown.starter}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
              Trial {overview.tenantsBreakdown.trialing}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-surface-subtle text-muted-foreground">
              Free {overview.tenantsBreakdown.free}
            </span>
          </div>
          <p className="mt-2 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            {isAr
              ? `${overview.trialsExpiringIn48h} تجربة تنتهي خلال 48 ساعة`
              : `${overview.trialsExpiringIn48h} trials expiring in 48h`}
          </p>
        </button>

        {/* 4. Trial -> Paid & AI Cost */}
        <button
          type="button"
          onClick={() => navigate('/ai-imports')}
          className="text-start rounded-2xl border border-border p-4 bg-surface transition-colors hover:border-primary cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">
              {isAr ? 'التحويل للمدفوع & تكلفة AI' : 'Trial→Paid & AI Cost'}
            </span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-foreground tabular-nums">
              {overview.trialToPaidRate}%
            </span>
            <span className="text-[11px] text-muted-foreground">
              {isAr ? 'تحويل' : 'conversion'}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground tabular-nums">
            {isAr
              ? `AI اليوم: ${overview.aiUsageToday.estimatedCostEgp} ج.م · الشهر: ${overview.aiUsageMonth.estimatedCostEgp} ج.م`
              : `AI Today: ${overview.aiUsageToday.estimatedCostEgp} EGP · Month: ${overview.aiUsageMonth.estimatedCostEgp} EGP`}
          </p>
        </button>
      </div>

      {/* Actionable Queues Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending InstaPay Queue */}
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
            <h2 className="text-sm font-bold text-foreground">
              {isAr ? 'أحدث طلبات InstaPay المعلّقة' : 'Latest Pending InstaPay Requests'}
            </h2>
            <Link
              to="/payments"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              <span>{isAr ? 'فتح الطابور' : 'Open Queue'}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          {pendingPayments.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              {isAr ? 'لا توجد طلبات معلّقة حالياً' : 'No pending requests right now'}
            </p>
          ) : (
            <div className="space-y-2">
              {pendingPayments.map((req) => (
                <Link
                  key={req.id}
                  to={`/payments?selected=${req.id}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-border/70 hover:border-primary/50 hover:bg-surface-subtle/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{req.businessName}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {req.planId} · {req.billingCycle} · {req.senderReference}
                    </p>
                  </div>
                  <div className="text-end shrink-0 ms-3">
                    <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {req.expectedAmountEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </p>
                    <p
                      className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                        req.waitingMinutes > 30 ? 'text-rose-500' : 'text-muted-foreground'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {req.waitingMinutes}m
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Trials Expiring in 48h */}
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
            <h2 className="text-sm font-bold text-foreground">
              {isAr ? 'تجارب تنتهي خلال 48 ساعة' : 'Trials Expiring Within 48h'}
            </h2>
            <Link
              to="/tenants?filter=expiring_48h"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              <span>{isAr ? 'عرض الكل' : 'View All'}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          {expiringTenants.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              {isAr ? 'لا توجد تجارب قريبة الانتهاء' : 'No trials expiring in the next 48h'}
            </p>
          ) : (
            <div className="space-y-2">
              {expiringTenants.map((tenant) => (
                <Link
                  key={tenant.tenantId}
                  to={`/tenants/${tenant.tenantId}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-border/70 hover:border-primary/50 hover:bg-surface-subtle/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{tenant.businessName}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {tenant.ownerName} · {tenant.ownerPhone}
                    </p>
                  </div>
                  <div className="text-end shrink-0 ms-3">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      {tenant.productsUsed} {isAr ? 'صنف' : 'items'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HomePage;
