import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Clock,
  CreditCard,
  LayoutDashboard,
  Receipt,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import { fetchOverviewData } from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { SpotlightCard } from '../../../src/components/ui/SpotlightCard';
import { LtrNumber } from '../../../src/components/ui/LtrNumber';

const HomePage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const dispatch = useAppDispatch();
  const overview = useAppSelector((state) => state.superAdmin.overview);
  const monthlyCosts = useAppSelector((state) => state.superAdmin.monthlyCosts);
  const refreshing = useAppSelector((state) => state.superAdmin.overviewLoading);
  const pendingPayments = useAppSelector((state) => state.superAdmin.paymentRequests).slice(0, 5);
  const expiringTenants = useAppSelector((state) => state.superAdmin.tenants).slice(0, 5);

  useEffect(() => {
    void dispatch(fetchOverviewData());
  }, [dispatch]);

  if (!overview) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 rounded-[20px] bg-[rgba(248,250,252,0.06)] border border-[rgba(255,255,255,0.08)]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-36 rounded-[18px] bg-[rgba(248,250,252,0.06)] border border-[rgba(255,255,255,0.08)]"
            />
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
        title={isAr ? 'نظرة عامة' : 'Overview'}
        subtitle={
          isAr
            ? 'ملخص سريع لطلبات InstaPay المعلّقة، الإيرادات الشهرية، المصاريف، والتجارب القريبة من الانتهاء.'
            : 'Quick snapshot of pending InstaPay transfers, monthly revenue, expenses, and expiring trials.'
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
        onRefresh={() => {
          void dispatch(fetchOverviewData());
        }}
        isRefreshing={refreshing}
        primaryAction={{
          label: isAr ? 'مراجعة التحويلات' : 'Review InstaPay',
          icon: CreditCard,
          onClick: () => navigate('/payments'),
        }}
      />

      {/* 4 Telemetry KPI Cards */}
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
          title={isAr ? 'التكاليف والمصاريف الشهرية' : 'Monthly Costs & Expenses'}
          value={`${(monthlyCosts?.totalEgp ?? overview.aiUsageMonth.estimatedCostEgp).toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          subValue={
            isAr
              ? `AI: ${monthlyCosts?.aiCostEgp ?? overview.aiUsageMonth.estimatedCostEgp} ج.م · ${monthlyCosts?.items.length ?? 1} بنود`
              : `AI: ${monthlyCosts?.aiCostEgp ?? overview.aiUsageMonth.estimatedCostEgp} EGP · ${monthlyCosts?.items.length ?? 1} items`
          }
          icon={Receipt}
          variant="cyan"
          badge={{
            text: isAr ? 'فحص البنود' : 'Inspect',
          }}
          footer={{
            label: isAr ? 'صافي بعد المصاريف' : 'Net after costs',
            value: `${Math.max(0, overview.mrrEgp - (monthlyCosts?.totalEgp ?? 0)).toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`,
          }}
          onClick={() => navigate('/expenses')}
        />
      </div>

      {/* Actionable Queues Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SpotlightCard variant="sky">
          <div className="p-5">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[rgba(255,255,255,0.08)]">
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'أحدث طلبات InstaPay المعلّقة' : 'Latest Pending InstaPay Requests'}
              </h2>
              <Link
                to="/payments"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#7DD3FC] hover:text-[#38BDF8] transition-colors"
              >
                <span>{isAr ? 'فتح الطابور' : 'Open Queue'}</span>
                <ArrowIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
            {pendingPayments.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-8 text-center">
                {isAr ? 'لا توجد طلبات معلّقة حالياً' : 'No pending requests right now'}
              </p>
            ) : (
              <div className="space-y-2">
                {pendingPayments.map((req) => (
                  <Link
                    key={req.id}
                    to={`/payments?selected=${req.id}`}
                    className="flex items-center justify-between p-3 rounded-xl glass-obsidian-recessed hover:border-[#38BDF8]/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#F8FAFC] truncate">
                        {req.businessName}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5">
                        <LtrNumber variant="mono">{req.planId}</LtrNumber> · {req.billingCycle} ·{' '}
                        <LtrNumber variant="mono">{req.senderReference}</LtrNumber>
                      </p>
                    </div>
                    <div className="text-end shrink-0 ms-3">
                      <p className="text-xs font-extrabold text-[#5EEAD4]">
                        <LtrNumber variant="display">
                          {req.expectedAmountEgp.toLocaleString()}
                        </LtrNumber>{' '}
                        {isAr ? 'ج.م' : 'EGP'}
                      </p>
                      <p
                        className={`text-[11px] font-semibold inline-flex items-center gap-1 mt-0.5 ${
                          req.waitingMinutes > 30 ? 'text-[#FDA4AF]' : 'text-[#94A3B8]'
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        <LtrNumber variant="mono">{req.waitingMinutes}m</LtrNumber>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </SpotlightCard>

        <SpotlightCard variant="default">
          <div className="p-5">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[rgba(255,255,255,0.08)]">
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'تجارب تنتهي خلال 48 ساعة' : 'Trials Expiring Within 48h'}
              </h2>
              <Link
                to="/tenants?filter=expiring_48h"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#7DD3FC] hover:text-[#38BDF8] transition-colors"
              >
                <span>{isAr ? 'عرض الكل' : 'View All'}</span>
                <ArrowIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
            {expiringTenants.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-8 text-center">
                {isAr ? 'لا توجد تجارب قريبة الانتهاء' : 'No trials expiring in the next 48h'}
              </p>
            ) : (
              <div className="space-y-2">
                {expiringTenants.map((tenant) => (
                  <Link
                    key={tenant.tenantId}
                    to={`/tenants/${tenant.tenantId}`}
                    className="flex items-center justify-between p-3 rounded-xl glass-obsidian-recessed hover:border-[#38BDF8]/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#F8FAFC] truncate">
                        {tenant.businessName}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5">
                        {tenant.ownerName} ·{' '}
                        <LtrNumber variant="mono">{tenant.ownerPhone}</LtrNumber>
                      </p>
                    </div>
                    <div className="text-end shrink-0 ms-3">
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FBBF24]/14 border border-[#FBBF24]/30 text-[#FBBF24]">
                        <LtrNumber variant="mono">{tenant.productsUsed}</LtrNumber>{' '}
                        {isAr ? 'صنف' : 'items'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
};

export default HomePage;
