import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Clock,
  CreditCard,
  LayoutDashboard,
  Receipt,
  Store,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchGrowthDataThunk,
  fetchOverviewData,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { LtrNumber } from '../../../src/components/ui/LtrNumber';

const TOOLTIP_STYLE = {
  backgroundColor: '#0B1226',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

const TENANT_CHART_COLORS = ['#F3D98B', '#38BDF8', '#5EEAD4', '#818CF8', '#FDA4AF'];

const HomePage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const dispatch = useAppDispatch();
  const overview = useAppSelector((state) => state.superAdmin.overview);
  const monthlyCosts = useAppSelector((state) => state.superAdmin.monthlyCosts);
  const funnel = useAppSelector((state) => state.superAdmin.funnel);
  const refreshing = useAppSelector((state) => state.superAdmin.overviewLoading);
  const pendingPayments = useAppSelector((state) => state.superAdmin.paymentRequests).slice(0, 6);
  const expiringTenants = useAppSelector((state) => state.superAdmin.tenants).slice(0, 6);

  useEffect(() => {
    void dispatch(fetchOverviewData());
    if (!funnel) {
      void dispatch(fetchGrowthDataThunk());
    }
  }, [dispatch, funnel]);

  const pnlData = useMemo(() => {
    if (!overview) return [];
    const costs = monthlyCosts?.totalEgp ?? 0;
    const net = Math.max(0, overview.mrrEgp - costs);
    return [
      { name: 'MRR', amount: overview.mrrEgp, fill: '#5EEAD4' },
      { name: isAr ? 'المصاريف' : 'Costs', amount: costs, fill: '#FDA4AF' },
      { name: isAr ? 'الصافي' : 'Net', amount: net, fill: '#38BDF8' },
    ];
  }, [overview, monthlyCosts, isAr]);

  const tenantMixData = useMemo(() => {
    if (!overview) return [];
    const b = overview.tenantsBreakdown;
    return [
      { name: 'Pro Brand', value: b.proBrand },
      { name: 'Starter', value: b.starter },
      { name: isAr ? 'تجربة' : 'Trialing', value: b.trialing },
      { name: 'Free', value: b.free },
      { name: isAr ? 'منتهي' : 'Expired', value: b.expired },
    ].filter((d) => d.value > 0);
  }, [overview, isAr]);

  const funnelSteps = useMemo(() => {
    if (!funnel) return [];
    const base = Math.max(1, funnel.signedUp);
    return [
      { label: isAr ? 'سجّل' : 'Signed Up', count: funnel.signedUp, pct: 100 },
      {
        label: isAr ? 'البروفايل' : 'Profile',
        count: funnel.profileCompleted,
        pct: Math.round((funnel.profileCompleted / base) * 100),
      },
      {
        label: isAr ? '10+ أصناف' : '10+ Items',
        count: funnel.addedTenPlusItems,
        pct: Math.round((funnel.addedTenPlusItems / base) * 100),
      },
      {
        label: isAr ? 'QR منشور' : 'QR Live',
        count: funnel.qrPublished,
        pct: Math.round((funnel.qrPublished / base) * 100),
      },
      {
        label: isAr ? 'مدفوع' : 'Paid',
        count: funnel.convertedToPaid,
        pct: Math.round((funnel.convertedToPaid / base) * 100),
      },
    ];
  }, [funnel, isAr]);

  if (!overview) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 rounded-xl bg-[rgba(248,250,252,0.06)] border border-[rgba(255,255,255,0.08)]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-[rgba(248,250,252,0.06)] border border-[rgba(255,255,255,0.08)]"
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
  const totalCosts = monthlyCosts?.totalEgp ?? overview.aiUsageMonth.estimatedCostEgp;
  const netProfit = overview.mrrEgp - totalCosts;

  return (
    <div className="space-y-5">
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
          void dispatch(fetchGrowthDataThunk());
        }}
        isRefreshing={refreshing}
        primaryAction={{
          label: isAr ? 'مراجعة التحويلات' : 'Review InstaPay',
          icon: CreditCard,
          onClick: () => navigate('/payments'),
        }}
      />

      {/* Row 1: 4 Dense Metric Cards (Flat-bordered, tabular-nums) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate('/payments')}
          className="text-start rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'طلبات InstaPay المعلّقة' : 'Pending InstaPay'}</span>
            <CreditCard className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {overview.pendingPaymentsCount}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                hasOverduePending
                  ? 'bg-[#F43F5E]/15 text-[#FDA4AF]'
                  : 'bg-[#14B8A6]/15 text-[#5EEAD4]'
              }`}
            >
              {hasOverduePending
                ? `${overview.oldestPendingMinutes}m (>30m)`
                : isAr
                  ? 'ضمن SLA'
                  : 'Within SLA'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
            {overview.pendingPaymentsAmountEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/expenses?tab=revenue')}
          className="text-start rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'الإيراد الشهري (MRR)' : 'Monthly Revenue (MRR)'}</span>
            <TrendingUp className="h-4 w-4 text-[#5EEAD4]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {overview.mrrEgp.toLocaleString()}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">{isAr ? 'ج.م' : 'EGP'}</span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4]">
              {paidTenants} {isAr ? 'مدفوع' : 'paid'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
            ARR: {overview.arrEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/tenants?filter=expiring_48h')}
          className="text-start rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'المطاعم والتجارب' : 'Tenants & Trials'}</span>
            <Store className="h-4 w-4 text-[#FBBF24]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {totalTenants}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBBF24]/15 text-[#FBBF24]">
              {overview.trialsExpiringIn48h} {isAr ? 'تنتهي ≤48س' : 'exp ≤ 48h'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
            {paidRatio}% {isAr ? 'مدفوع' : 'paid'} · {overview.tenantsBreakdown.free} Free
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/expenses')}
          className="text-start rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'المصاريف وصافي الربح' : 'Costs & Net Profit'}</span>
            <Receipt className="h-4 w-4 text-[#7DD3FC]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {totalCosts.toLocaleString()}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">{isAr ? 'ج.م' : 'EGP'}</span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC]">
              {isAr ? 'صافي' : 'Net'}: {Math.max(0, netProfit).toLocaleString()}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
            AI: {monthlyCosts?.aiCostEgp ?? overview.aiUsageMonth.estimatedCostEgp}{' '}
            {isAr ? 'ج.م' : 'EGP'}
          </p>
        </button>
      </div>

      {/* Row 2: Action Tiles (P&L + Funnel | Tenants Mix) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Tile 1: Monthly P&L + Activation Funnel */}
        <div className="lg:col-span-7 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#38BDF8]" />
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'الأداء المالي وقمع التحويل' : 'P&L & Activation Funnel'}
              </h2>
            </div>
            <Link
              to="/expenses?tab=analysis"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7DD3FC] hover:text-[#38BDF8]"
            >
              <span>{isAr ? 'عرض التحليل' : 'View all'}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-6 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pnlData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={10} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val) => [`${Number(val).toLocaleString()} EGP`]}
                  />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                    {pnlData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="md:col-span-6 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-semibold">{isAr ? 'مراحل تفعيل المطاعم' : 'Onboarding Funnel'}</span>
                <Link to="/growth" className="text-[11px] font-semibold text-[#7DD3FC] hover:underline">
                  {isAr ? 'التفاصيل' : 'Details'}
                </Link>
              </div>
              {funnelSteps.map((s) => (
                <div key={s.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1]">{s.label}</span>
                    <span className="font-mono font-bold text-[#F8FAFC] tabular-nums">
                      {s.count} <span className="text-[#64748B] font-normal">({s.pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#050914] overflow-hidden">
                    <div
                      className="h-full bg-[#38BDF8]"
                      style={{ width: `${s.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tile 2: Tenants Breakdown */}
        <div className="lg:col-span-5 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-[#5EEAD4]" />
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'توزيع المطاعم حسب الباقة' : 'Tenants by Plan'}
              </h2>
            </div>
            <Link
              to="/tenants"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7DD3FC] hover:text-[#38BDF8]"
            >
              <span>{isAr ? 'عرض الكل' : 'View all'}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 my-auto">
            <div className="h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={tenantMixData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={68}
                    paddingAngle={3}
                  >
                    {tenantMixData.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={TENANT_CHART_COLORS[idx % TENANT_CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex-1 w-full divide-y divide-[rgba(255,255,255,0.06)] text-xs">
              {tenantMixData.map((item, idx) => {
                const pct = totalTenants > 0 ? Math.round((item.value / totalTenants) * 100) : 0;
                return (
                  <div key={item.name} className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: TENANT_CHART_COLORS[idx % TENANT_CHART_COLORS.length],
                        }}
                      />
                      <span className="text-[#CBD5E1] truncate">{item.name}</span>
                    </div>
                    <span className="font-mono font-bold text-[#F8FAFC] tabular-nums">
                      {item.value} <span className="text-[#64748B] font-normal">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Dense Workqueues (Pattern 6 & 8) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5">
          <div className="flex items-center justify-between pb-3 mb-1 border-b border-[rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'طابور تحويلات InstaPay' : 'InstaPay Verification Queue'}
              </h2>
            </div>
            <Link
              to="/payments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7DD3FC] hover:text-[#38BDF8]"
            >
              <span>{isAr ? 'فتح الطابور' : 'View all'}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingPayments.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-8 text-center">
              {isAr ? 'لا توجد طلبات معلّقة حالياً' : 'No pending requests right now'}
            </p>
          ) : (
            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {pendingPayments.map((req) => (
                <Link
                  key={req.id}
                  to={`/payments?selected=${req.id}`}
                  className="flex items-center justify-between py-2.5 px-2 -mx-2 rounded-lg hover:bg-[rgba(255,255,255,0.04)] transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        req.waitingMinutes > 30 ? 'bg-[#F43F5E]' : 'bg-[#FBBF24]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                        {req.businessName}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] truncate">
                        <LtrNumber variant="mono">{req.planId}</LtrNumber> · {req.billingCycle} ·{' '}
                        <LtrNumber variant="mono">{req.senderReference}</LtrNumber>
                      </p>
                    </div>
                  </div>
                  <div className="text-end shrink-0 ms-3">
                    <p className="text-xs font-bold text-[#5EEAD4] tabular-nums">
                      {req.expectedAmountEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </p>
                    <p
                      className={`text-[11px] inline-flex items-center gap-1 tabular-nums ${
                        req.waitingMinutes > 30 ? 'text-[#FDA4AF]' : 'text-[#94A3B8]'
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

        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5">
          <div className="flex items-center justify-between pb-3 mb-1 border-b border-[rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#FBBF24]" />
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'تجارب تنتهي خلال 48 ساعة' : 'Trials Expiring Within 48h'}
              </h2>
            </div>
            <Link
              to="/tenants?filter=expiring_48h"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7DD3FC] hover:text-[#38BDF8]"
            >
              <span>{isAr ? 'عرض الكل' : 'View all'}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          {expiringTenants.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-8 text-center">
              {isAr ? 'لا توجد تجارب قريبة الانتهاء' : 'No trials expiring in the next 48h'}
            </p>
          ) : (
            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {expiringTenants.map((tenant) => (
                <Link
                  key={tenant.tenantId}
                  to={`/tenants/${tenant.tenantId}`}
                  className="flex items-center justify-between py-2.5 px-2 -mx-2 rounded-lg hover:bg-[rgba(255,255,255,0.04)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                      {tenant.businessName}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] truncate">
                      {tenant.ownerName} · <LtrNumber variant="mono">{tenant.ownerPhone}</LtrNumber>
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBBF24]/14 text-[#FBBF24] tabular-nums shrink-0 ms-3">
                    {tenant.productsUsed} {isAr ? 'صنف' : 'items'}
                  </span>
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
