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
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { SpotlightCard } from '../../../src/components/ui/SpotlightCard';
import { LtrNumber } from '../../../src/components/ui/LtrNumber';

const TOOLTIP_STYLE = {
  backgroundColor: '#0F172A',
  border: '1px solid rgba(56, 189, 248, 0.28)',
  borderRadius: '12px',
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
  const pendingPayments = useAppSelector((state) => state.superAdmin.paymentRequests).slice(0, 5);
  const expiringTenants = useAppSelector((state) => state.superAdmin.tenants).slice(0, 5);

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
      { name: isAr ? 'MRR' : 'MRR', amount: overview.mrrEgp, fill: '#5EEAD4' },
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

  const funnelData = useMemo(() => {
    if (!funnel) return [];
    return [
      { step: isAr ? 'سجّل' : 'Signed Up', count: funnel.signedUp },
      { step: isAr ? 'البروفايل' : 'Profile', count: funnel.profileCompleted },
      { step: isAr ? '10+ أصناف' : '10+ Items', count: funnel.addedTenPlusItems },
      { step: isAr ? 'QR منشور' : 'QR Live', count: funnel.qrPublished },
      { step: isAr ? 'مدفوع' : 'Paid', count: funnel.convertedToPaid },
    ];
  }, [funnel, isAr]);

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
  const funnelConvPct =
    funnel && funnel.signedUp > 0
      ? Math.round((funnel.convertedToPaid / funnel.signedUp) * 100)
      : 0;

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
          void dispatch(fetchGrowthDataThunk());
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

      {/* 3 Executive Visual Charts (P&L Snapshot, Tenant Mix, Activation Funnel) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 1. P&L Snapshot */}
        <SpotlightCard variant="sky" className="lg:col-span-4 h-full">
          <div className="p-5 h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#38BDF8]" />
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'الإيرادات مقابل المصاريف' : 'Monthly P&L Snapshot'}
                </h2>
              </div>
              <Link
                to="/expenses?tab=analysis"
                className="text-[11px] font-bold text-[#7DD3FC] hover:underline"
              >
                {isAr ? 'التحليل' : 'Analysis'}
              </Link>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pnlData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={10} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val) => [`${Number(val).toLocaleString()} EGP`]}
                  />
                  <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                    {pnlData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </SpotlightCard>

        {/* 2. Tenants Mix by Plan */}
        <SpotlightCard variant="default" className="lg:col-span-4 h-full">
          <div className="p-5 h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-[#5EEAD4]" />
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'توزيع المطاعم والباقات' : 'Tenants by Plan'}
                </h2>
              </div>
              <Link
                to="/tenants"
                className="text-[11px] font-bold text-[#7DD3FC] hover:underline"
              >
                {isAr ? 'المطاعم' : 'Tenants'}
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-44 w-40 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={tenantMixData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={38}
                      outerRadius={64}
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
              <div className="flex-1 space-y-1.5 text-xs">
                {tenantMixData.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: TENANT_CHART_COLORS[idx % TENANT_CHART_COLORS.length],
                        }}
                      />
                      <span className="text-[#CBD5E1] truncate">{item.name}</span>
                    </div>
                    <span className="font-mono font-bold text-[#F8FAFC]">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </SpotlightCard>

        {/* 3. Activation Funnel */}
        <SpotlightCard variant="default" className="lg:col-span-4 h-full">
          <div className="p-5 h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#F3D98B]" />
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'قمع التحويل للمدفوع' : 'Activation Funnel'}
                </h2>
              </div>
              <Link
                to="/growth"
                className="text-[11px] font-bold text-[#7DD3FC] hover:underline"
              >
                {funnelConvPct}% {isAr ? 'تحويل' : 'paid'}
              </Link>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData} layout="vertical" margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis type="number" stroke="#94A3B8" fontSize={10} />
                  <YAxis
                    type="category"
                    dataKey="step"
                    stroke="#94A3B8"
                    fontSize={10}
                    width={64}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" fill="#38BDF8" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </SpotlightCard>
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
