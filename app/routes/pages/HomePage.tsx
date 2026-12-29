import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Clock,
  CreditCard,
  LayoutDashboard,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from '../../../app/context/LanguageContext';
import { superAdminApi } from '../../../src/api/superAdminApi';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import type { ManualPaymentRequest, OverviewKpis, TenantSummary } from '../../../src/types/superAdmin';

const HomePage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [overview, setOverview] = useState<OverviewKpis | null>(null);
  const [pendingPayments, setPendingPayments] = useState<ManualPaymentRequest[]>([]);
  const [expiringTenants, setExpiringTenants] = useState<TenantSummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const [ov, payments, expiring] = await Promise.all([
      superAdminApi.getOverview(),
      superAdminApi.getPaymentRequests('pending_verification'),
      superAdminApi.getTenants({ filter: 'expiring_48h' }),
    ]);
    setOverview(ov);
    setPendingPayments(payments.slice(0, 5));
    setExpiringTenants(expiring.slice(0, 5));
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      superAdminApi.getOverview(),
      superAdminApi.getPaymentRequests('pending_verification'),
      superAdminApi.getTenants({ filter: 'expiring_48h' }),
    ]).then(([ov, payments, expiring]) => {
      if (!active) return;
      setOverview(ov);
      setPendingPayments(payments.slice(0, 5));
      setExpiringTenants(expiring.slice(0, 5));
    });
    return () => {
      active = false;
    };
  }, []);

  if (!overview) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 rounded-2xl bg-[var(--card)] border border-[var(--color-border)]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-[var(--card)] border border-[var(--color-border)]" />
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
  const paidTenants = overview.tenantsBreakdown.starter + overview.tenantsBreakdown.proBrand;
  const paidRatio = totalTenants > 0 ? Math.round((paidTenants / totalTenants) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'نظرة عامة تنفيذية' : 'Executive SaaS Overview'}
        subtitle={
          isAr
            ? 'متابعة طلبات InstaPay المعلّقة، الإيرادات الشهرية، وتجارب المطاعم'
            : 'Real-time InstaPay queue, MRR/ARR, trial expirations, and AI unit economics'
        }
        icon={LayoutDashboard}
        iconVariant="primary"
        badges={[
          {
            text: 'InstaPay: 01278988474',
            variant: 'cyan',
            isLive: true,
          },
          ...(hasOverduePending
            ? [
                {
                  text: isAr
                    ? `SLA تنبيه: ${overview.oldestPendingMinutes}د`
                    : `SLA Alert: ${overview.oldestPendingMinutes}m`,
                  variant: 'destructive' as const,
                },
              ]
            : []),
        ]}
        onRefresh={async () => {
          setRefreshing(true);
          await loadData();
          setRefreshing(false);
        }}
        isRefreshing={refreshing}
        primaryAction={{
          label: isAr ? 'مراجعة التحويلات' : 'Review InstaPay',
          icon: CreditCard,
          onClick: () => navigate('/payments'),
        }}
      />

      {/* 4 Mot7km Telemetry KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <TelemetryKpiCard
          title={isAr ? 'طلبات InstaPay المعلّقة' : 'Pending InstaPay'}
          value={overview.pendingPaymentsCount}
          subValue={`${overview.pendingPaymentsAmountEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          icon={CreditCard}
          variant={hasOverduePending ? 'destructive' : 'primary'}
          badge={{
            text: hasOverduePending
              ? isAr
                ? `${overview.oldestPendingMinutes}د (>30د)`
                : `${overview.oldestPendingMinutes}m (>30m)`
              : isAr
                ? 'ضمن SLA'
                : 'Within SLA',
            isLive: hasOverduePending,
          }}
          footer={{
            label: isAr ? 'طابور التحقق اليدوي' : 'Manual verification queue',
            value: isAr ? 'فتح' : 'Open',
          }}
          onClick={() => navigate('/payments')}
        />

        <TelemetryKpiCard
          title={isAr ? 'الإيراد الشهري (MRR)' : 'Actual MRR'}
          value={`${overview.mrrEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          subValue={`ARR: ${overview.arrEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          icon={TrendingUp}
          variant="success"
          badge={{
            text: `${paidTenants} ${isAr ? 'مدفوع' : 'paid'}`,
            trend: 'up',
          }}
          footer={{
            label: isAr ? 'نسبة المدفوع' : 'Paid share',
            value: `${paidRatio}%`,
          }}
          onClick={() => navigate('/plans')}
        />

        <TelemetryKpiCard
          title={isAr ? 'المطاعم والتجارب' : 'Tenants & Trials'}
          value={totalTenants}
          subValue={`Pro ${overview.tenantsBreakdown.proBrand} · Starter ${overview.tenantsBreakdown.starter} · Trial ${overview.tenantsBreakdown.trialing}`}
          icon={Store}
          variant={overview.trialsExpiringIn48h > 0 ? 'warning' : 'info'}
          badge={{
            text: isAr
              ? `${overview.trialsExpiringIn48h} تنتهي خلال 48س`
              : `${overview.trialsExpiringIn48h} exp ≤ 48h`,
          }}
          progress={{ value: paidRatio }}
          footer={{
            label: isAr ? 'باقة Free' : 'Free tier',
            value: overview.tenantsBreakdown.free,
          }}
          onClick={() => navigate('/tenants?filter=expiring_48h')}
        />

        <TelemetryKpiCard
          title={isAr ? 'التحويل للمدفوع & AI' : 'Trial→Paid & AI Cost'}
          value={`${overview.trialToPaidRate}%`}
          subValue={
            isAr
              ? `AI اليوم: ${overview.aiUsageToday.estimatedCostEgp} ج.م`
              : `AI Today: ${overview.aiUsageToday.estimatedCostEgp} EGP`
          }
          icon={Sparkles}
          variant="cyan"
          badge={{
            text: `${overview.aiUsageMonth.jobsCount} ${isAr ? 'مهمة/شهر' : 'jobs/mo'}`,
          }}
          footer={{
            label: isAr ? 'تكلفة AI الشهر' : 'Monthly AI Cost',
            value: `${overview.aiUsageMonth.estimatedCostEgp} ${isAr ? 'ج.م' : 'EGP'}`,
          }}
          onClick={() => navigate('/ai-imports')}
        />
      </div>

      {/* Actionable Queues Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--card)] p-4 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--color-border)]">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              {isAr ? 'أحدث طلبات InstaPay المعلّقة' : 'Latest Pending InstaPay Requests'}
            </h2>
            <Link
              to="/payments"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline"
            >
              <span>{isAr ? 'فتح الطابور' : 'Open Queue'}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          {pendingPayments.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              {isAr ? 'لا توجد طلبات معلّقة حالياً' : 'No pending requests right now'}
            </p>
          ) : (
            <div className="space-y-2">
              {pendingPayments.map((req) => (
                <Link
                  key={req.id}
                  to={`/payments?selected=${req.id}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border)] hover:border-[var(--primary)]/50 hover:bg-[var(--surface)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {req.businessName}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {req.planId} · {req.billingCycle} · {req.senderReference}
                    </p>
                  </div>
                  <div className="text-end shrink-0 ms-3">
                    <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {req.expectedAmountEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </p>
                    <p
                      className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                        req.waitingMinutes > 30 ? 'text-rose-500' : 'text-[var(--text-muted)]'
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

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--card)] p-4 shadow-[var(--card-shadow)]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--color-border)]">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              {isAr ? 'تجارب تنتهي خلال 48 ساعة' : 'Trials Expiring Within 48h'}
            </h2>
            <Link
              to="/tenants?filter=expiring_48h"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline"
            >
              <span>{isAr ? 'عرض الكل' : 'View All'}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          {expiringTenants.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              {isAr ? 'لا توجد تجارب قريبة الانتهاء' : 'No trials expiring in the next 48h'}
            </p>
          ) : (
            <div className="space-y-2">
              {expiringTenants.map((tenant) => (
                <Link
                  key={tenant.tenantId}
                  to={`/tenants/${tenant.tenantId}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border)] hover:border-[var(--primary)]/50 hover:bg-[var(--surface)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {tenant.businessName}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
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
