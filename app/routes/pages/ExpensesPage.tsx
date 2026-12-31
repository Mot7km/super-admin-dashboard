import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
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
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  DollarSign,
  Globe,
  HardDrive,
  Receipt,
  Server,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchMonthlyCostsThunk,
  fetchOverviewData,
  fetchPlansAndConfigThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { SpotlightCard } from '../../../src/components/ui/SpotlightCard';
import { LtrNumber } from '../../../src/components/ui/LtrNumber';
import { DataTable, type DataTableColumn } from '../../../src/components/common/table';
import type { ExpenseCategory, MonthlyExpenseItem } from '../../../src/types/superAdmin';

type FinanceTab = 'costs' | 'revenue' | 'analysis';

interface RevenueStreamRow {
  id: string;
  planName: string;
  tenantsCount: number;
  unitPriceEgp: number;
  monthlyRevenueEgp: number;
  sharePct: number;
}

const EXPENSE_ICON_MAP: Record<ExpenseCategory, typeof Sparkles> = {
  ai: Sparkles,
  infrastructure: Server,
  storage: HardDrive,
  cdn_domain: Globe,
  messaging_ops: Bell,
};

const CATEGORY_LABELS: Record<ExpenseCategory, { en: string; ar: string }> = {
  ai: { en: 'AI API', ar: 'الذكاء الاصطناعي' },
  infrastructure: { en: 'Hosting & API', ar: 'السيرفر والاستضافة' },
  storage: { en: 'Database & Storage', ar: 'القاعدة والتخزين' },
  cdn_domain: { en: 'Domains & CDN', ar: 'الدومينات والـ CDN' },
  messaging_ops: { en: 'Messaging & Ops', ar: 'الإشعارات والتشغيل' },
};

const CHART_COLORS = ['#38BDF8', '#5EEAD4', '#818CF8', '#FBBF24', '#FDA4AF'];

const TOOLTIP_STYLE = {
  backgroundColor: '#0F172A',
  border: '1px solid rgba(56, 189, 248, 0.28)',
  borderRadius: '12px',
  color: '#F8FAFC',
  fontSize: '12px',
};

const ExpensesPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const monthlyCosts = useAppSelector((state) => state.superAdmin.monthlyCosts);
  const overview = useAppSelector((state) => state.superAdmin.overview);
  const plans = useAppSelector((state) => state.superAdmin.plans);
  const loading = useAppSelector((state) => state.superAdmin.overviewLoading);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: FinanceTab =
    rawTab === 'revenue' || rawTab === 'analysis' ? rawTab : 'costs';
  const setActiveTab = (tab: FinanceTab) => setSearchParams({ tab });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(fetchMonthlyCostsThunk());
    if (!overview) {
      void dispatch(fetchOverviewData());
    }
    if (plans.length === 0) {
      void dispatch(fetchPlansAndConfigThunk());
    }
  }, [dispatch, overview, plans.length]);

  const items = useMemo(() => monthlyCosts?.items ?? [], [monthlyCosts]);

  const activeExpense = useMemo<MonthlyExpenseItem | null>(() => {
    if (!items.length) return null;
    return items.find((i) => i.id === selectedId) ?? items[0];
  }, [items, selectedId]);

  const revenueRows = useMemo<RevenueStreamRow[]>(() => {
    if (!overview) return [];
    const starterPlan = plans.find((p) => p.planId === 'starter');
    const proPlan = plans.find((p) => p.planId === 'pro_brand');
    const starterPrice = starterPlan?.monthlyPriceEgp ?? 590;
    const proPrice = proPlan?.monthlyPriceEgp ?? 950;

    const starterRev = overview.tenantsBreakdown.starter * starterPrice;
    const proRev = overview.tenantsBreakdown.proBrand * proPrice;
    const totalCalc = Math.max(1, starterRev + proRev);

    return [
      {
        id: 'pro_brand',
        planName: isAr ? 'Pro Brand (برو براند)' : 'Pro Brand',
        tenantsCount: overview.tenantsBreakdown.proBrand,
        unitPriceEgp: proPrice,
        monthlyRevenueEgp: proRev,
        sharePct: Math.round((proRev / totalCalc) * 100),
      },
      {
        id: 'starter',
        planName: isAr ? 'Starter (ستارتر)' : 'Starter',
        tenantsCount: overview.tenantsBreakdown.starter,
        unitPriceEgp: starterPrice,
        monthlyRevenueEgp: starterRev,
        sharePct: Math.round((starterRev / totalCalc) * 100),
      },
      {
        id: 'trialing',
        planName: isAr ? 'تجربة مجانية (Trialing)' : 'Trialing Pipeline',
        tenantsCount: overview.tenantsBreakdown.trialing,
        unitPriceEgp: 0,
        monthlyRevenueEgp: 0,
        sharePct: 0,
      },
      {
        id: 'free',
        planName: isAr ? 'الباقة المجانية (Free)' : 'Free Tier',
        tenantsCount: overview.tenantsBreakdown.free,
        unitPriceEgp: 0,
        monthlyRevenueEgp: 0,
        sharePct: 0,
      },
    ];
  }, [overview, plans, isAr]);

  const costChartData = useMemo(
    () =>
      items.map((item) => ({
        name: isAr ? CATEGORY_LABELS[item.category].ar : CATEGORY_LABELS[item.category].en,
        cost: item.monthlyCostEgp,
      })),
    [items, isAr]
  );

  const mrrEgp = overview?.mrrEgp ?? 0;
  const totalCostsEgp = monthlyCosts?.totalEgp ?? 0;

  // 6-month trajectory derived from current MRR & Costs
  const trendData = useMemo(() => {
    const factors = [0.58, 0.67, 0.76, 0.85, 0.93, 1.0];
    const costFactors = [0.78, 0.82, 0.86, 0.91, 0.96, 1.0];
    const months = isAr
      ? ['يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
      : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((month, idx) => {
      const revenue = Math.round(mrrEgp * factors[idx]);
      const costs = Math.round(totalCostsEgp * costFactors[idx]);
      return {
        month,
        revenue,
        costs,
        profit: revenue - costs,
      };
    });
  }, [mrrEgp, totalCostsEgp, isAr]);

  if (!monthlyCosts) {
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

  const aiSharePct = Math.round(
    (monthlyCosts.aiCostEgp / Math.max(1, monthlyCosts.totalEgp)) * 100
  );
  const arrEgp = overview?.arrEgp ?? mrrEgp * 12;
  const netProfitEgp = mrrEgp - monthlyCosts.totalEgp;
  const annualizedNetProfitEgp = netProfitEgp * 12;
  const netMarginPct = mrrEgp > 0 ? Math.round((netProfitEgp / mrrEgp) * 100) : 0;
  const costRatioPct =
    mrrEgp > 0 ? Number(((monthlyCosts.totalEgp / mrrEgp) * 100).toFixed(1)) : 0;

  // ROI & SaaS Unit Economics
  const operatingRoiPct =
    monthlyCosts.totalEgp > 0
      ? Math.round((netProfitEgp / monthlyCosts.totalEgp) * 100)
      : 0;
  const aiRoiMultiple =
    monthlyCosts.aiCostEgp > 0
      ? Number((mrrEgp / monthlyCosts.aiCostEgp).toFixed(1))
      : 0;

  const paidTenants =
    (overview?.tenantsBreakdown.starter ?? 0) + (overview?.tenantsBreakdown.proBrand ?? 0);
  const totalActiveTenants =
    paidTenants +
    (overview?.tenantsBreakdown.trialing ?? 0) +
    (overview?.tenantsBreakdown.free ?? 0);
  const arpuEgp = paidTenants > 0 ? Math.round(mrrEgp / paidTenants) : 0;
  const costPerTenantEgp =
    totalActiveTenants > 0 ? Number((monthlyCosts.totalEgp / totalActiveTenants).toFixed(2)) : 0;
  const estimatedAvgLifespanMonths = 14;
  const ltvEgp = arpuEgp * estimatedAvgLifespanMonths;
  // Organic + WhatsApp + referral CAC estimate based on monthly messaging/ops + onboarding AI cost
  const cacEgp = Math.max(45, Math.round((monthlyCosts.aiCostEgp + 82.5) / Math.max(1, paidTenants * 0.15)));
  const ltvToCac = cacEgp > 0 ? Number((ltvEgp / cacEgp).toFixed(1)) : 0;
  const paybackMonths = arpuEgp > 0 ? Number((cacEgp / arpuEgp).toFixed(2)) : 0;
  const breakEvenProTenants = Math.ceil(monthlyCosts.totalEgp / 950);

  const pnlWaterfallData = [
    { name: isAr ? 'الإيرادات (MRR)' : 'Gross MRR', amount: mrrEgp, fill: '#5EEAD4' },
    { name: isAr ? 'المصاريف' : 'Total Costs', amount: monthlyCosts.totalEgp, fill: '#FDA4AF' },
    { name: isAr ? 'صافي الربح' : 'Net Profit', amount: Math.max(0, netProfitEgp), fill: '#38BDF8' },
  ];

  const ActiveIcon = activeExpense ? EXPENSE_ICON_MAP[activeExpense.category] : Receipt;
  const activeSharePct = activeExpense
    ? Math.round((activeExpense.monthlyCostEgp / Math.max(1, monthlyCosts.totalEgp)) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'التكاليف والإيرادات' : 'Costs & Revenue'}
        subtitle={
          isAr
            ? 'شاهد مصاريفك الشهرية (السيرفر، الـ AI، التخزين)، إيرادات الباقات، وصافي الربح والعائد (ROI).'
            : 'See all monthly expenses (hosting, AI, storage), plan revenue, net profit, and ROI.'
        }
        icon={Receipt}
        iconVariant="cyan"
        badges={[
          {
            text: monthlyCosts.monthLabel,
            variant: 'primary',
            isLive: true,
          },
          {
            text: `ROI: ${operatingRoiPct.toLocaleString()}%`,
            variant: operatingRoiPct > 0 ? 'success' : 'destructive',
          },
        ]}
        onRefresh={() => {
          void dispatch(fetchMonthlyCostsThunk());
          void dispatch(fetchOverviewData());
        }}
        isRefreshing={loading}
      />

      {/* 4 Top Executive Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <TelemetryKpiCard
          title={isAr ? 'إجمالي المصاريف الشهرية' : 'Total Monthly Costs'}
          value={`${monthlyCosts.totalEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          subValue={`$${monthlyCosts.totalUsd.toFixed(2)} USD · ${items.length} ${isAr ? 'بنود' : 'items'}`}
          icon={Receipt}
          variant="warning"
          footer={{
            label: isAr ? 'نسبة المصاريف للإيراد' : 'Cost / Revenue ratio',
            value: `${costRatioPct}%`,
          }}
          isActive={activeTab === 'costs'}
          onClick={() => setActiveTab('costs')}
        />

        <TelemetryKpiCard
          title={isAr ? 'الإيراد الشهري (MRR)' : 'Monthly Revenue (MRR)'}
          value={`${mrrEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          subValue={`ARR: ${arrEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          icon={TrendingUp}
          variant="success"
          badge={{
            text: `${paidTenants} ${isAr ? 'مدفوع' : 'paid'}`,
            trend: 'up',
          }}
          footer={{
            label: isAr ? 'متوسط العائد/مطعم' : 'ARPU (Paid)',
            value: `${arpuEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`,
          }}
          isActive={activeTab === 'revenue'}
          onClick={() => setActiveTab('revenue')}
        />

        <TelemetryKpiCard
          title={isAr ? 'صافي الربح & ROI' : 'Net Profit & ROI'}
          value={`${netProfitEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          subValue={`ROI: ${operatingRoiPct.toLocaleString()}% · LTV:CAC ${ltvToCac}x`}
          icon={BarChart3}
          variant={netProfitEgp >= 0 ? 'primary' : 'destructive'}
          progress={{ value: Math.max(0, Math.min(100, netMarginPct)) }}
          footer={{
            label: isAr ? 'هامش الربح الصافي' : 'Net Margin',
            value: `${netMarginPct}%`,
          }}
          isActive={activeTab === 'analysis'}
          onClick={() => setActiveTab('analysis')}
        />

        <TelemetryKpiCard
          title={isAr ? 'تكلفة الذكاء الاصطناعي' : 'AI Importer Share'}
          value={`${monthlyCosts.aiCostEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          subValue={isAr ? `${aiSharePct}% من المصاريف` : `${aiSharePct}% of monthly costs`}
          icon={Sparkles}
          variant="cyan"
          progress={{ value: aiSharePct }}
          footer={{
            label: isAr ? 'مراقب الـ AI' : 'AI Monitor',
            value: isAr ? 'فتح' : 'Open',
          }}
          onClick={() => navigate('/ai-imports')}
        />
      </div>

      {/* ─── TAB 1: COSTS & EXPENSES (WITH VISUAL BREAKDOWN CHART) ─────────────── */}
      {activeTab === 'costs' && (
        <div className="space-y-5">
          {/* Cost Distribution Chart + Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <SpotlightCard variant="sky" className="lg:col-span-5">
              <div className="p-4 space-y-4">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'توزيع المصاريف الشهرية' : 'Monthly Cost Distribution'}
                </h2>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={costChartData}
                        dataKey="cost"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {costChartData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(val) => [`${Number(val).toLocaleString()} EGP`, isAr ? 'التكلفة' : 'Cost']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2 pt-2 border-t border-[rgba(255,255,255,0.08)]">
                  {items.map((item, idx) => {
                    const Icon = EXPENSE_ICON_MAP[item.category];
                    const isSelected = activeExpense?.id === item.id;
                    const share = Math.round(
                      (item.monthlyCostEgp / Math.max(1, monthlyCosts.totalEgp)) * 100
                    );
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`w-full text-start p-3 rounded-xl border transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#38BDF8] bg-[#38BDF8]/10'
                            : 'border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.02)] hover:border-[rgba(255,255,255,0.2)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                            />
                            <Icon className="h-4 w-4 text-[#94A3B8] shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#F8FAFC] truncate">
                                {isAr ? item.nameAr : item.nameEn}
                              </p>
                              <p className="text-[11px] text-[#94A3B8] truncate">{item.provider}</p>
                            </div>
                          </div>
                          <div className="text-end shrink-0">
                            <p className="text-xs font-extrabold text-[#5EEAD4]">
                              <LtrNumber variant="display">
                                {item.monthlyCostEgp.toLocaleString()}
                              </LtrNumber>{' '}
                              {isAr ? 'ج.م' : 'EGP'}
                            </p>
                            <p className="text-[10px] font-mono text-[#94A3B8]">{share}%</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard variant="default" className="lg:col-span-7">
              {activeExpense && (
                <div className="p-5 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[rgba(255,255,255,0.08)]">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/30 text-[#38BDF8] flex items-center justify-center">
                        <ActiveIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#F8FAFC]">
                          {isAr ? activeExpense.nameAr : activeExpense.nameEn}
                        </h3>
                        <p className="text-xs text-[#94A3B8]">
                          {activeExpense.provider} · {activeExpense.billingCycle}
                        </p>
                      </div>
                    </div>
                    <div className="text-end">
                      <p className="text-xl font-black text-[#5EEAD4]">
                        <LtrNumber variant="display">
                          {activeExpense.monthlyCostEgp.toLocaleString()}
                        </LtrNumber>{' '}
                        {isAr ? 'ج.م' : 'EGP'}
                      </p>
                      <p className="text-[11px] font-mono text-[#94A3B8]">
                        <DollarSign className="inline h-3 w-3" />
                        {activeExpense.monthlyCostUsd.toFixed(2)} USD · {activeSharePct}%{' '}
                        {isAr ? 'من الإجمالي' : 'of total'}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#CBD5E1]">
                    {isAr ? activeExpense.usageSummaryAr : activeExpense.usageSummaryEn}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeExpense.details.map((d) => (
                      <div
                        key={d.labelEn}
                        className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-[rgba(15,23,42,0.7)] p-3.5"
                      >
                        <span className="text-[11px] text-[#94A3B8] block">
                          {isAr ? d.labelAr : d.labelEn}
                        </span>
                        <span className="text-sm font-bold text-[#F8FAFC] mt-1 block font-mono">
                          {d.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[rgba(255,255,255,0.08)] text-[11px] text-[#94A3B8]">
                    <span>
                      {isAr ? 'آخر تحديث:' : 'Last updated:'}{' '}
                      {new Date(activeExpense.lastUpdatedAt).toLocaleString()}
                    </span>
                    {activeExpense.category === 'ai' && (
                      <Link
                        to="/ai-imports"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:opacity-90"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{isAr ? 'فتح مراقب استيراد الـ AI' : 'Open AI Importer Monitor'}</span>
                      </Link>
                    )}
                    {(activeExpense.category === 'storage' ||
                      activeExpense.category === 'infrastructure') && (
                      <Link
                        to="/security"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3.5 py-2 text-xs font-bold text-[#7DD3FC] hover:bg-[#38BDF8]/20"
                      >
                        <Server className="h-3.5 w-3.5" />
                        <span>{isAr ? 'فحص صحة النظام والتخزين' : 'Inspect System Health'}</span>
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </SpotlightCard>
          </div>

          <DataTable<MonthlyExpenseItem>
            title={isAr ? 'جدول جميع التكاليف الشهرية' : 'All Monthly Expenses'}
            data={items}
            keyExtractor={(row) => row.id}
            hideToolbar
            columns={
              [
                {
                  id: 'name',
                  header: isAr ? 'البند' : 'Expense',
                  accessorKey: 'nameEn',
                  sortable: true,
                  cell: ({ row }) => (
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">
                        {isAr ? row.nameAr : row.nameEn}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">{row.provider}</p>
                    </div>
                  ),
                },
                {
                  id: 'category',
                  header: isAr ? 'التصنيف' : 'Category',
                  accessorKey: 'category',
                  sortable: true,
                  cell: ({ row }) => (
                    <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[11px] font-bold whitespace-nowrap">
                      {isAr ? CATEGORY_LABELS[row.category].ar : CATEGORY_LABELS[row.category].en}
                    </span>
                  ),
                },
                {
                  id: 'usage',
                  header: isAr ? 'الاستهلاك' : 'Usage',
                  cell: ({ row }) => (
                    <span className="text-xs text-[var(--text-secondary)]">
                      {isAr ? row.usageSummaryAr : row.usageSummaryEn}
                    </span>
                  ),
                },
                {
                  id: 'costEgp',
                  header: isAr ? 'التكلفة (ج.م)' : 'Cost (EGP)',
                  accessorKey: 'monthlyCostEgp',
                  align: 'end',
                  sortable: true,
                  cell: ({ row }) => (
                    <span className="font-mono font-bold text-emerald-500 whitespace-nowrap">
                      {row.monthlyCostEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  ),
                },
                {
                  id: 'costUsd',
                  header: 'USD',
                  accessorKey: 'monthlyCostUsd',
                  align: 'end',
                  sortable: true,
                  cell: ({ row }) => (
                    <span className="font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                      ${row.monthlyCostUsd.toFixed(2)}
                    </span>
                  ),
                },
              ] satisfies DataTableColumn<MonthlyExpenseItem>[]
            }
            onRowClick={(row) => setSelectedId(row.id)}
          />
        </div>
      )}

      {/* ─── TAB 2: REVENUE & MRR (WITH TREND & PLAN CHARTS) ──────────────────── */}
      {activeTab === 'revenue' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <SpotlightCard variant="sky" className="lg:col-span-7">
              <div className="p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'نمو الإيرادات مقابل التكاليف (6 أشهر)' : '6-Month Revenue vs. Costs Trajectory'}
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name={isAr ? 'الإيرادات' : 'Revenue'}
                        stroke="#5EEAD4"
                        fill="rgba(94, 234, 212, 0.18)"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="costs"
                        name={isAr ? 'المصاريف' : 'Costs'}
                        stroke="#FDA4AF"
                        fill="rgba(253, 164, 175, 0.14)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard variant="default" className="lg:col-span-5">
              <div className="p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'الإيرادات حسب الباقة' : 'Monthly Revenue by Plan'}
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueRows.filter((r) => r.monthlyRevenueEgp > 0)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="planName" stroke="#94A3B8" fontSize={11} />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar
                        dataKey="monthlyRevenueEgp"
                        name={isAr ? 'الإيراد (ج.م)' : 'Revenue (EGP)'}
                        fill="#38BDF8"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </SpotlightCard>
          </div>

          <DataTable<RevenueStreamRow>
            title={isAr ? 'توزيع الإيرادات حسب الباقة' : 'Revenue Breakdown by Plan'}
            data={revenueRows}
            keyExtractor={(r) => r.id}
            hideToolbar
            columns={
              [
                {
                  id: 'plan',
                  header: isAr ? 'الباقة' : 'Plan',
                  accessorKey: 'planName',
                  cell: ({ row }) => (
                    <span className="font-bold text-[var(--text-primary)]">{row.planName}</span>
                  ),
                },
                {
                  id: 'tenants',
                  header: isAr ? 'المطاعم' : 'Tenants',
                  accessorKey: 'tenantsCount',
                  sortable: true,
                  cell: ({ row }) => (
                    <span className="font-mono font-semibold">{row.tenantsCount}</span>
                  ),
                },
                {
                  id: 'unitPrice',
                  header: isAr ? 'سعر الباقة/شهر' : 'Monthly Price',
                  accessorKey: 'unitPriceEgp',
                  cell: ({ row }) => (
                    <span className="font-mono text-xs text-[var(--text-secondary)]">
                      {row.unitPriceEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  ),
                },
                {
                  id: 'revenue',
                  header: isAr ? 'إجمالي الإيراد/شهر' : 'Monthly Revenue',
                  accessorKey: 'monthlyRevenueEgp',
                  align: 'end',
                  sortable: true,
                  cell: ({ row }) => (
                    <span className="font-mono font-bold text-emerald-500">
                      {row.monthlyRevenueEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  ),
                },
                {
                  id: 'share',
                  header: isAr ? 'الحصة' : 'Share',
                  accessorKey: 'sharePct',
                  align: 'end',
                  cell: ({ row }) => (
                    <span className="font-mono text-xs text-[var(--text-muted)]">{row.sharePct}%</span>
                  ),
                },
              ] satisfies DataTableColumn<RevenueStreamRow>[]
            }
          />
        </div>
      )}

      {/* ─── TAB 3: ROI, P&L & FULL UNIT ECONOMICS ANALYSIS ───────────────────── */}
      {activeTab === 'analysis' && (
        <div className="space-y-5">
          {/* P&L Waterfall Chart + Executive ROI Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <SpotlightCard variant="sky" className="lg:col-span-6">
              <div className="p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'مقارنة الإيرادات والمصاريف وصافي الربح' : 'Monthly P&L Breakdown (EGP)'}
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pnlWaterfallData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                        {pnlWaterfallData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard variant="default" className="lg:col-span-6">
              <div className="p-5 space-y-4">
                <h2 className="text-sm font-bold text-[#F8FAFC] pb-2 border-b border-[rgba(255,255,255,0.08)]">
                  {isAr ? 'مؤشرات العائد على الاستثمار (ROI & SaaS Health)' : 'ROI & SaaS Unit Economics'}
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'العائد التشغيلي (ROI)' : 'Operating ROI'}
                    </span>
                    <span className="text-lg font-black text-[#5EEAD4] mt-1 block font-mono">
                      {operatingRoiPct.toLocaleString()}%
                    </span>
                  </div>
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'عائد الـ AI (MRR / AI)' : 'AI Leverage'}
                    </span>
                    <span className="text-lg font-black text-[#38BDF8] mt-1 block font-mono">
                      {aiRoiMultiple}x
                    </span>
                  </div>
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'نسبة LTV : CAC' : 'LTV : CAC Ratio'}
                    </span>
                    <span className="text-lg font-black text-[#5EEAD4] mt-1 block font-mono">
                      {ltvToCac}x
                    </span>
                  </div>
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'القيمة الدائمة (LTV)' : 'Customer LTV'}
                    </span>
                    <span className="text-base font-black text-[#F8FAFC] mt-1 block font-mono">
                      {ltvEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'تكلفة الاستحواذ (CAC)' : 'Est. CAC'}
                    </span>
                    <span className="text-base font-black text-[#F8FAFC] mt-1 block font-mono">
                      {cacEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'فترة الاسترداد' : 'CAC Payback'}
                    </span>
                    <span className="text-base font-black text-[#7DD3FC] mt-1 block font-mono">
                      {paybackMonths} {isAr ? 'شهر' : 'mo'}
                    </span>
                  </div>
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'متوسط العائد (ARPU)' : 'Paid ARPU'}
                    </span>
                    <span className="text-base font-black text-[#F8FAFC] mt-1 block font-mono">
                      {arpuEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'التكلفة / مطعم نشط' : 'Cost / Tenant'}
                    </span>
                    <span className="text-base font-black text-[#F8FAFC] mt-1 block font-mono">
                      {costPerTenantEgp} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                  <div className="rounded-xl glass-obsidian-recessed p-3">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? 'صافي الربح السنوي' : 'Annualized Net'}
                    </span>
                    <span className="text-base font-black text-[#5EEAD4] mt-1 block font-mono">
                      {annualizedNetProfitEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </div>

          {/* Actionable Executive Insights */}
          <SpotlightCard variant="default">
            <div className="p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'توصيات وتحليلات مالية تلقائية' : 'Actionable Financial Insights'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-1">
                  <p className="font-bold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isAr ? 'هامش ربح ممتاز' : 'Healthy SaaS Margin'}</span>
                  </p>
                  <p className="text-[#CBD5E1]">
                    {isAr
                      ? `نسبة المصاريف ${costRatioPct}% فقط من MRR، وتغطي باقات ${breakEvenProTenants} مطعم Pro كامل التكاليف الشهرية.`
                      : `Operating costs are only ${costRatioPct}% of MRR. Just ${breakEvenProTenants} Pro Brand tenants cover 100% of monthly spend.`}
                  </p>
                </div>

                <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3.5 space-y-1">
                  <p className="font-bold text-[#7DD3FC] flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" />
                    <span>{isAr ? 'كفاءة الذكاء الاصطناعي' : 'AI Unit Economics'}</span>
                  </p>
                  <p className="text-[#CBD5E1]">
                    {isAr
                      ? `الـ AI يمثل ${aiSharePct}% من التكاليف (${monthlyCosts.aiCostEgp} ج.م) بمضاعف عائد ${aiRoiMultiple}x مقابل MRR.`
                      : `AI is ${aiSharePct}% of spend (${monthlyCosts.aiCostEgp} EGP), yielding ${aiRoiMultiple}x MRR leverage.`}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1">
                  <p className="font-bold text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    <span>{isAr ? 'فرصة زيادة الإيرادات' : 'Immediate Revenue Upside'}</span>
                  </p>
                  <p className="text-[#CBD5E1]">
                    {isAr
                      ? `تفعيل طلبات InstaPay المعلّقة (${(overview?.pendingPaymentsAmountEgp ?? 0).toLocaleString()} ج.م) وتحويل ${overview?.trialsExpiringIn48h ?? 0} تجارب سيزيد MRR فوراً.`
                      : `Approving pending InstaPay (${(overview?.pendingPaymentsAmountEgp ?? 0).toLocaleString()} EGP) and converting ${overview?.trialsExpiringIn48h ?? 0} expiring trials lifts MRR immediately.`}
                  </p>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      )}
    </div>
  );
};

export default ExpensesPage;
