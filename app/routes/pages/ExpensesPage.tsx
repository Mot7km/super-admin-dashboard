import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Edit3,
  Globe,
  HardDrive,
  Plus,
  Receipt,
  Server,
  Sparkles,
  Trash2,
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
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  deleteExpenseThunk,
  fetchMonthlyCostsThunk,
  fetchOverviewData,
  fetchPaymentRequestsThunk,
  fetchPlansAndConfigThunk,
  upsertExpenseThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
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

const CYCLE_LABELS: Record<MonthlyExpenseItem['billingCycle'], { en: string; ar: string }> = {
  monthly: { en: 'Fixed Monthly', ar: 'ثابت شهرياً' },
  usage_based: { en: 'Usage-Based', ar: 'حسب الاستهلاك' },
  annual_amortized: { en: 'Annual (Amortized)', ar: 'سنوي مقسم شهرياً' },
};

const CHART_COLORS = ['#38BDF8', '#5EEAD4', '#818CF8', '#FBBF24', '#FDA4AF'];

const TOOLTIP_STYLE = {
  backgroundColor: '#0B1226',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

const EMPTY_EXPENSE_DRAFT: MonthlyExpenseItem = {
  id: '',
  category: 'infrastructure',
  nameEn: '',
  nameAr: '',
  provider: '',
  monthlyCostEgp: 0,
  monthlyCostUsd: 0,
  billingCycle: 'monthly',
  usageSummaryEn: '',
  usageSummaryAr: '',
  details: [],
  lastUpdatedAt: new Date().toISOString(),
};

const ExpensesPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { can } = useAuth();
  const { showToast } = useToast();
  const canManage = can('manage_plans');

  const monthlyCosts = useAppSelector((state) => state.superAdmin.monthlyCosts);
  const overview = useAppSelector((state) => state.superAdmin.overview);
  const plans = useAppSelector((state) => state.superAdmin.plans);
  const paymentRequests = useAppSelector((state) => state.superAdmin.paymentRequests);
  const loading = useAppSelector((state) => state.superAdmin.overviewLoading);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: FinanceTab =
    rawTab === 'revenue' || rawTab === 'analysis' ? rawTab : 'costs';
  const setActiveTab = (tab: FinanceTab) => setSearchParams({ tab });

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<MonthlyExpenseItem>(EMPTY_EXPENSE_DRAFT);

  useEffect(() => {
    void dispatch(fetchMonthlyCostsThunk());
    if (!overview) {
      void dispatch(fetchOverviewData());
    }
    if (plans.length === 0) {
      void dispatch(fetchPlansAndConfigThunk());
    }
    if (paymentRequests.length === 0) {
      void dispatch(fetchPaymentRequestsThunk('all'));
    }
  }, [dispatch, overview, plans.length, paymentRequests.length]);

  const items = useMemo(() => monthlyCosts?.items ?? [], [monthlyCosts]);

  const topExpense = useMemo<MonthlyExpenseItem | null>(() => {
    if (!items.length) return null;
    return [...items].sort((a, b) => b.monthlyCostEgp - a.monthlyCostEgp)[0];
  }, [items]);

  const starterPrice = useMemo(
    () => plans.find((p) => p.planId === 'starter')?.monthlyPriceEgp ?? 590,
    [plans]
  );
  const proPrice = useMemo(
    () => plans.find((p) => p.planId === 'pro_brand')?.monthlyPriceEgp ?? 950,
    [plans]
  );

  const revenueRows = useMemo<RevenueStreamRow[]>(() => {
    if (!overview) return [];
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
  }, [overview, starterPrice, proPrice, isAr]);

  const costChartData = useMemo(
    () =>
      items.map((item) => ({
        name: isAr ? CATEGORY_LABELS[item.category].ar : CATEGORY_LABELS[item.category].en,
        cost: item.monthlyCostEgp,
      })),
    [items, isAr]
  );

  const fixedCostsEgp = useMemo(
    () =>
      items
        .filter((i) => i.billingCycle !== 'usage_based')
        .reduce((s, i) => s + i.monthlyCostEgp, 0),
    [items]
  );
  const variableCostsEgp = useMemo(
    () =>
      items
        .filter((i) => i.billingCycle === 'usage_based')
        .reduce((s, i) => s + i.monthlyCostEgp, 0),
    [items]
  );

  const approvedInstaPay = useMemo(
    () => paymentRequests.filter((r) => r.status === 'approved'),
    [paymentRequests]
  );
  const pendingInstaPay = useMemo(
    () => paymentRequests.filter((r) => r.status === 'pending_verification'),
    [paymentRequests]
  );
  const collectedInstaPayEgp = useMemo(
    () => approvedInstaPay.reduce((s, r) => s + r.expectedAmountEgp, 0),
    [approvedInstaPay]
  );
  const pendingInstaPayEgp = useMemo(
    () => pendingInstaPay.reduce((s, r) => s + r.expectedAmountEgp, 0),
    [pendingInstaPay]
  );

  if (!monthlyCosts) {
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

  const mrrEgp = overview?.mrrEgp ?? 0;
  const arrEgp = overview?.arrEgp ?? mrrEgp * 12;
  const totalCostsEgp = monthlyCosts.totalEgp;
  const netProfitEgp = mrrEgp - totalCostsEgp;
  const annualizedNetProfitEgp = netProfitEgp * 12;
  const netMarginPct = mrrEgp > 0 ? Math.round((netProfitEgp / mrrEgp) * 100) : 0;
  const costRatioPct =
    mrrEgp > 0 ? Number(((totalCostsEgp / mrrEgp) * 100).toFixed(1)) : 0;
  const operatingRoiPct =
    totalCostsEgp > 0 ? Math.round((netProfitEgp / totalCostsEgp) * 100) : 0;
  const aiSharePct = Math.round(
    (monthlyCosts.aiCostEgp / Math.max(1, totalCostsEgp)) * 100
  );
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
    totalActiveTenants > 0 ? Number((totalCostsEgp / totalActiveTenants).toFixed(2)) : 0;
  const breakEvenProTenants = Math.ceil(totalCostsEgp / Math.max(1, proPrice));
  const breakEvenStarterTenants = Math.ceil(totalCostsEgp / Math.max(1, starterPrice));
  const coverageMultiple =
    totalCostsEgp > 0 ? Number((mrrEgp / totalCostsEgp).toFixed(1)) : 0;

  const pnlWaterfallData = [
    { name: isAr ? 'الإيرادات (MRR)' : 'Gross MRR', amount: mrrEgp, fill: '#5EEAD4' },
    { name: isAr ? 'المصاريف' : 'Total Costs', amount: totalCostsEgp, fill: '#FDA4AF' },
    {
      name: isAr ? 'صافي الربح' : 'Net Profit',
      amount: Math.max(0, netProfitEgp),
      fill: '#38BDF8',
    },
  ];

  const openAddModal = () => {
    setDraft({ ...EMPTY_EXPENSE_DRAFT, lastUpdatedAt: new Date().toISOString() });
    setModalOpen(true);
  };

  const openEditModal = (item: MonthlyExpenseItem) => {
    setDraft({ ...item });
    setModalOpen(true);
  };

  const handleSaveExpense = async () => {
    if (!draft.nameEn.trim() && !draft.nameAr.trim()) return;
    const finalNameEn = draft.nameEn.trim() || draft.nameAr.trim();
    const finalNameAr = draft.nameAr.trim() || draft.nameEn.trim();
    const res = await dispatch(
      upsertExpenseThunk({
        ...draft,
        nameEn: finalNameEn,
        nameAr: finalNameAr,
        provider: draft.provider.trim() || 'Manual Entry',
        usageSummaryEn: draft.usageSummaryEn.trim() || 'Recorded monthly cost',
        usageSummaryAr: draft.usageSummaryAr.trim() || 'مصروف شهري مسجل',
      })
    );
    setModalOpen(false);
    if (upsertExpenseThunk.fulfilled.match(res)) {
      showToast(
        isAr ? 'تم حفظ المصروف وتحديث الإجمالي' : 'Expense saved & totals updated',
        'success'
      );
    }
  };

  const handleDeleteExpense = async (item: MonthlyExpenseItem) => {
    const res = await dispatch(deleteExpenseThunk(item.id));
    if (deleteExpenseThunk.fulfilled.match(res)) {
      if (expandedId === item.id) setExpandedId(null);
      showToast(isAr ? 'تم حذف المصروف' : 'Expense deleted', 'info');
    }
  };

  return (
    <div className="space-y-5">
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
          void dispatch(fetchPaymentRequestsThunk('all'));
        }}
        isRefreshing={loading}
      >
        {canManage && activeTab === 'costs' && (
          <button
            type="button"
            onClick={openAddModal}
            className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isAr ? 'إضافة مصروف' : 'Add Expense'}</span>
          </button>
        )}
      </PageHeader>

      {/* 4 Top Dense Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('costs')}
          className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
            activeTab === 'costs'
              ? 'border-[#38BDF8]/55 bg-[#070D1D]'
              : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">
              {isAr ? 'إجمالي المصاريف الشهرية' : 'Total Monthly Costs'}
            </span>
            <Receipt className="h-4 w-4 text-[#FBBF24]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {totalCostsEgp.toLocaleString()}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">
                {isAr ? 'ج.م' : 'EGP'}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBBF24]/15 text-[#FBBF24] tabular-nums">
              {costRatioPct}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
            ${monthlyCosts.totalUsd.toFixed(2)} USD · {items.length} {isAr ? 'بنود' : 'items'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('revenue')}
          className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
            activeTab === 'revenue'
              ? 'border-[#38BDF8]/55 bg-[#070D1D]'
              : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">
              {isAr ? 'الإيراد الشهري (MRR)' : 'Monthly Revenue (MRR)'}
            </span>
            <TrendingUp className="h-4 w-4 text-[#5EEAD4]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {mrrEgp.toLocaleString()}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">
                {isAr ? 'ج.م' : 'EGP'}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4] tabular-nums">
              {paidTenants} {isAr ? 'مدفوع' : 'paid'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
            ARR: {arrEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'} · ARPU {arpuEgp.toLocaleString()}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('analysis')}
          className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
            activeTab === 'analysis'
              ? 'border-[#38BDF8]/55 bg-[#070D1D]'
              : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'صافي الربح & ROI' : 'Net Profit & ROI'}</span>
            <BarChart3 className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {netProfitEgp.toLocaleString()}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">
                {isAr ? 'ج.م' : 'EGP'}
              </span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                netProfitEgp >= 0
                  ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                  : 'bg-[#F43F5E]/15 text-[#FDA4AF]'
              }`}
            >
              {netMarginPct}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
            ROI: {operatingRoiPct.toLocaleString()}% · {coverageMultiple}x{' '}
            {isAr ? 'تغطية' : 'coverage'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/ai-imports')}
          className="text-start rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">
              {isAr ? 'تكلفة الذكاء الاصطناعي' : 'AI Importer Share'}
            </span>
            <Sparkles className="h-4 w-4 text-[#7DD3FC]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {monthlyCosts.aiCostEgp.toLocaleString()}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">
                {isAr ? 'ج.م' : 'EGP'}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC] tabular-nums">
              {aiSharePct}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#94A3B8]">
            {isAr ? `${aiSharePct}% من المصاريف` : `${aiSharePct}% of monthly costs`}
          </p>
        </button>
      </div>

      {/* ─── SECTION 1: COSTS & EXPENSES ─────────────────────────────────────── */}
      {activeTab === 'costs' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'توزيع المصاريف الشهرية' : 'Monthly Cost Distribution'}
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4 my-auto">
                <div className="h-44 w-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={costChartData}
                        dataKey="cost"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={68}
                        paddingAngle={3}
                      >
                        {costChartData.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(val) => [
                          `${Number(val).toLocaleString()} EGP`,
                          isAr ? 'التكلفة' : 'Cost',
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex-1 w-full divide-y divide-[rgba(255,255,255,0.06)] text-xs">
                  {items.map((item, idx) => {
                    const share = Math.round(
                      (item.monthlyCostEgp / Math.max(1, totalCostsEgp)) * 100
                    );
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-2 py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                          />
                          <span className="text-[#CBD5E1] truncate">
                            {isAr
                              ? CATEGORY_LABELS[item.category].ar
                              : CATEGORY_LABELS[item.category].en}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-[#F8FAFC] tabular-nums shrink-0">
                          {share}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <div>
                  <h2 className="text-sm font-bold text-[#F8FAFC]">
                    {isAr ? 'هيكل المصاريف الثابتة والمتغيرة' : 'Burn Structure & Cost Drivers'}
                  </h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    {isAr
                      ? 'فصل التكاليف الثابتة الشهرية عن التكاليف المرتبطة بالاستهلاك.'
                      : 'Fixed monthly baseline separated from usage-based variable spend.'}
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[#5EEAD4] tabular-nums">
                  {totalCostsEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'} · $
                  {monthlyCosts.totalUsd.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#94A3B8]">
                      {isAr ? 'مصاريف ثابتة' : 'Fixed Baseline'}
                    </span>
                    <span className="font-mono font-bold text-[#7DD3FC] tabular-nums">
                      {fixedCostsEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#070D1D] overflow-hidden">
                    <div
                      className="h-full bg-[#38BDF8]"
                      style={{
                        width: `${Math.round((fixedCostsEgp / Math.max(1, totalCostsEgp)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#94A3B8]">
                      {isAr ? 'حسب الاستهلاك (AI / Ops)' : 'Usage-Based'}
                    </span>
                    <span className="font-mono font-bold text-[#5EEAD4] tabular-nums">
                      {variableCostsEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#070D1D] overflow-hidden">
                    <div
                      className="h-full bg-[#5EEAD4]"
                      style={{
                        width: `${Math.round((variableCostsEgp / Math.max(1, totalCostsEgp)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {topExpense && (
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <DollarSign className="h-4 w-4 text-[#FBBF24] shrink-0" />
                    <span className="text-[#94A3B8]">
                      {isAr ? 'أكبر بند تكلفة:' : 'Top cost driver:'}
                    </span>
                    <span className="font-semibold text-[#F8FAFC] truncate">
                      {isAr ? topExpense.nameAr : topExpense.nameEn}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[#FBBF24] tabular-nums">
                    {topExpense.monthlyCostEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'} (
                    {Math.round((topExpense.monthlyCostEgp / Math.max(1, totalCostsEgp)) * 100)}%)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Full-Width All Monthly Expenses List (Dense py-2.5 divided rows) */}
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'جميع بنود التكاليف الشهرية' : 'All Monthly Expenses'}
                </h2>
                <p className="text-[11px] text-[#94A3B8]">
                  {isAr
                    ? 'كل مصروف بتفاصيله واستهلاكه مع أزرار التعديل والحذف مباشرة.'
                    : 'Every expense with usage, cost share, and direct edit/delete actions.'}
                </p>
              </div>
              <span className="text-xs font-mono text-[#94A3B8] tabular-nums">
                {items.length} {isAr ? 'بنود' : 'items'}
              </span>
            </div>

            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {items.map((item, idx) => {
                const Icon = EXPENSE_ICON_MAP[item.category];
                const share = Math.round(
                  (item.monthlyCostEgp / Math.max(1, totalCostsEgp)) * 100
                );
                const isExpanded = expandedId === item.id;

                return (
                  <div key={item.id} className="py-2.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        <div className="h-8 w-8 rounded-lg bg-[#38BDF8]/12 text-[#38BDF8] flex items-center justify-center shrink-0">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                              {isAr ? item.nameAr : item.nameEn}
                            </p>
                            <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/12 text-[#7DD3FC] text-[10px] font-semibold">
                              {isAr
                                ? CATEGORY_LABELS[item.category].ar
                                : CATEGORY_LABELS[item.category].en}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.06)] text-[#94A3B8] text-[10px] font-medium">
                              {isAr
                                ? CYCLE_LABELS[item.billingCycle].ar
                                : CYCLE_LABELS[item.billingCycle].en}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#94A3B8] mt-0.5 truncate">
                            {item.provider} · {isAr ? item.usageSummaryAr : item.usageSummaryEn}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 ms-auto">
                        <div className="text-end tabular-nums">
                          <p className="text-xs font-bold text-[#5EEAD4]">
                            {item.monthlyCostEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                          </p>
                          <p className="text-[11px] font-mono text-[#94A3B8]">
                            ${item.monthlyCostUsd.toFixed(2)} · {share}%
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          {item.details.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : item.id)}
                              className="btn-secondary rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              {isExpanded
                                ? isAr
                                  ? 'إخفاء'
                                  : 'Hide'
                                : isAr
                                  ? 'التفاصيل'
                                  : 'Details'}
                            </button>
                          )}
                          {item.category === 'ai' && (
                            <Link
                              to="/ai-imports"
                              className="btn-secondary rounded-md px-2.5 py-1 text-[11px] font-semibold text-[#7DD3FC]"
                            >
                              {isAr ? 'مراقب AI' : 'AI Monitor'}
                            </Link>
                          )}
                          {(item.category === 'storage' || item.category === 'infrastructure') && (
                            <Link
                              to="/security?tab=team_health"
                              className="btn-secondary rounded-md px-2.5 py-1 text-[11px] font-semibold text-[#7DD3FC]"
                            >
                              {isAr ? 'صحة النظام' : 'Health'}
                            </Link>
                          )}
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="btn-secondary rounded-md p-1.5 cursor-pointer"
                                aria-label={isAr ? 'تعديل' : 'Edit'}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteExpense(item)}
                                className="btn-danger rounded-md p-1.5 cursor-pointer"
                                aria-label={isAr ? 'حذف' : 'Delete'}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && item.details.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                        {item.details.map((d) => (
                          <div
                            key={d.labelEn}
                            className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-2.5"
                          >
                            <span className="text-[11px] text-[#94A3B8] block">
                              {isAr ? d.labelAr : d.labelEn}
                            </span>
                            <span className="text-xs font-bold text-[#F8FAFC] mt-0.5 block font-mono tabular-nums">
                              {d.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─── SECTION 2: REAL REVENUE & INSTAPAY CASH COLLECTION ─────────────── */}
      {activeTab === 'revenue' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3">
              <div className="pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr
                    ? 'الإيراد الشهري المتكرر حسب الباقة'
                    : 'Monthly Recurring Revenue by Plan'}
                </h2>
              </div>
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
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#5EEAD4]" />
                  <span>{isAr ? 'تحصيل InstaPay الفعلي' : 'InstaPay Cash Collection'}</span>
                </h2>
                <Link to="/payments" className="text-xs font-semibold text-[#7DD3FC] hover:text-[#38BDF8]">
                  {isAr ? 'فتح الطابور' : 'Open Queue'}
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3">
                  <span className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'محصّل ومفعّل' : 'Collected & Approved'}
                  </span>
                  <p className="text-lg font-extrabold text-[#5EEAD4] mt-1 font-mono tabular-nums">
                    {collectedInstaPayEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                  </p>
                  <span className="text-[11px] text-[#94A3B8] tabular-nums">
                    {approvedInstaPay.length} {isAr ? 'عملية' : 'payments'}
                  </span>
                </div>
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3">
                  <span className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'معلّق بانتظار التأكيد' : 'Pending Verification'}
                  </span>
                  <p className="text-lg font-extrabold text-[#FBBF24] mt-1 font-mono tabular-nums">
                    {pendingInstaPayEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                  </p>
                  <span className="text-[11px] text-[#94A3B8] tabular-nums">
                    {pendingInstaPay.length} {isAr ? 'طلبات' : 'requests'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-[#94A3B8] block mb-1">
                  {isAr ? 'أحدث تحويلات InstaPay:' : 'Latest InstaPay Requests:'}
                </span>
                <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                  {paymentRequests.slice(0, 3).map((r) => (
                    <div
                      key={r.id}
                      className="py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#F8FAFC] truncate">{r.businessName}</p>
                        <p className="text-[11px] text-[#94A3B8]">
                          {r.planId} · {r.billingCycle}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold shrink-0 tabular-nums ${
                          r.status === 'approved'
                            ? 'text-[#5EEAD4]'
                            : r.status === 'rejected'
                              ? 'text-[#FDA4AF]'
                              : 'text-[#FBBF24]'
                        }`}
                      >
                        {r.expectedAmountEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'توزيع الإيرادات والمطاعم حسب الباقة' : 'Revenue & Tenants by Plan'}
              </h2>
              <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                {revenueRows.length} {isAr ? 'باقات' : 'plans'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {revenueRows.map((row) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-3 transition-colors hover:border-[#38BDF8]/45"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#F8FAFC] leading-snug">{row.planName}</h3>
                    <span className="shrink-0 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.04)] px-2 py-0.5 text-[11px] font-mono font-semibold text-[#CBD5E1] tabular-nums">
                      {row.sharePct}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914]/70 px-2.5 py-2">
                      <span className="block text-[10px] text-[#94A3B8]">
                        {isAr ? 'المطاعم' : 'Tenants'}
                      </span>
                      <Link
                        to={`/tenants?plan=${row.id}`}
                        className="mt-0.5 inline-flex items-center gap-1 font-mono text-sm font-bold text-[#7DD3FC] hover:text-[#38BDF8] hover:underline tabular-nums"
                      >
                        {row.tenantsCount}
                      </Link>
                    </div>
                    <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914]/70 px-2.5 py-2">
                      <span className="block text-[10px] text-[#94A3B8]">
                        {isAr ? 'سعر الباقة/شهر' : 'Monthly Price'}
                      </span>
                      <span className="mt-0.5 block font-mono text-xs font-semibold text-[#CBD5E1] tabular-nums">
                        {row.unitPriceEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[rgba(255,255,255,0.06)]">
                    <span className="text-[#94A3B8]">
                      {isAr ? 'إجمالي الإيراد/شهر' : 'Monthly Revenue'}
                    </span>
                    <span className="font-mono font-bold text-[#5EEAD4] tabular-nums">
                      {row.monthlyRevenueEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <span>{isAr ? 'الحصة من الإيراد' : 'Revenue Share'}</span>
                      <span className="font-mono tabular-nums">{row.sharePct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[rgba(255,255,255,0.08)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#5EEAD4] transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, row.sharePct))}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── SECTION 3: VERIFIABLE P&L, BREAK-EVEN & UNIT COST ANALYSIS ──────── */}
      {activeTab === 'analysis' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3">
              <div className="pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'مقارنة الإيرادات والمصاريف وصافي الربح' : 'Monthly P&L Breakdown (EGP)'}
                </h2>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pnlWaterfallData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                      {pnlWaterfallData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
              <div className="pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'الربحية ونقطة التعادل (Real Metrics)' : 'Profitability & Break-Even'}
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3">
                  <span className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'العائد التشغيلي (ROI)' : 'Operating ROI'}
                  </span>
                  <span className="text-lg font-extrabold text-[#5EEAD4] mt-1 block font-mono tabular-nums">
                    {operatingRoiPct.toLocaleString()}%
                  </span>
                </div>
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3">
                  <span className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'هامش الربح الصافي' : 'Net Profit Margin'}
                  </span>
                  <span className="text-lg font-extrabold text-[#38BDF8] mt-1 block font-mono tabular-nums">
                    {netMarginPct}%
                  </span>
                </div>
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3">
                  <span className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'تغطية المصاريف' : 'Cost Coverage'}
                  </span>
                  <span className="text-lg font-extrabold text-[#F8FAFC] mt-1 block font-mono tabular-nums">
                    {coverageMultiple}x
                  </span>
                </div>
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3">
                  <span className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'متوسط العائد/مدفوع' : 'Paid ARPU'}
                  </span>
                  <span className="text-sm font-bold text-[#F8FAFC] mt-1 block font-mono tabular-nums">
                    {arpuEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                  </span>
                </div>
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3">
                  <span className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'التكلفة لكل مطعم نشط' : 'Cost / Active Tenant'}
                  </span>
                  <span className="text-sm font-bold text-[#FBBF24] mt-1 block font-mono tabular-nums">
                    {costPerTenantEgp} {isAr ? 'ج.م' : 'EGP'}
                  </span>
                </div>
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3">
                  <span className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'نقطة التعادل' : 'Break-Even'}
                  </span>
                  <span className="text-sm font-bold text-[#F8FAFC] mt-1 block font-mono tabular-nums">
                    {breakEvenProTenants} Pro / {breakEvenStarterTenants} Starter
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-[#38BDF8]/25 bg-[#38BDF8]/8 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#CBD5E1]">
                  {isAr ? 'صافي الربح السنوي المتوقع:' : 'Projected Annualized Net Profit:'}
                </span>
                <span className="font-mono font-extrabold text-sm text-[#5EEAD4] tabular-nums">
                  {annualizedNetProfitEgp.toLocaleString()} {isAr ? 'ج.م / سنة' : 'EGP / yr'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3">
            <div className="pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'ملخص الأداء الفعلي' : 'Real Financial Summary'}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3.5 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#5EEAD4] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#F8FAFC]">
                    {isAr ? 'المصاريف الثابتة مقابل المتغيرة' : 'Fixed vs. Variable Burn'}
                  </p>
                  <p className="text-[#94A3B8] mt-1 tabular-nums">
                    {isAr
                      ? `التكاليف الثابتة ${fixedCostsEgp.toLocaleString()} ج.م/شهر والمتغيرة ${variableCostsEgp.toLocaleString()} ج.م/شهر.`
                      : `Fixed baseline is ${fixedCostsEgp.toLocaleString()} EGP/mo; usage-based spend is ${variableCostsEgp.toLocaleString()} EGP/mo.`}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3.5 flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#F8FAFC]">
                    {isAr ? 'كفاءة تكلفة الـ AI' : 'AI Cost Efficiency'}
                  </p>
                  <p className="text-[#94A3B8] mt-1 tabular-nums">
                    {isAr
                      ? `استهلاك الـ AI (${monthlyCosts.aiCostEgp} ج.م) يمثل ${aiSharePct}% من المصاريف، بعائد ${aiRoiMultiple}x مقابل MRR.`
                      : `AI spend (${monthlyCosts.aiCostEgp} EGP) is ${aiSharePct}% of total costs (${aiRoiMultiple}x MRR multiple).`}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3.5 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-[#FBBF24] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#F8FAFC]">
                    {isAr ? 'هامش الأمان فوق التعادل' : 'Break-Even Safety Margin'}
                  </p>
                  <p className="text-[#94A3B8] mt-1 tabular-nums">
                    {isAr
                      ? `لديك ${paidTenants} مطعم مدفوع مقابل نقطة تعادل ${breakEvenProTenants} مطاعم Pro فقط.`
                      : `You have ${paidTenants} paid tenants vs. a break-even requirement of ${breakEvenProTenants} Pro tenants.`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Expense Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040813]/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl border border-[rgba(255,255,255,0.12)] bg-[#070D1D] p-5 space-y-4 text-xs">
            <h3 className="text-base font-bold text-[#F8FAFC] pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
              {draft.id
                ? isAr
                  ? 'تعديل المصروف'
                  : 'Edit Expense'
                : isAr
                  ? 'إضافة مصروف شهري جديد'
                  : 'Add Monthly Expense'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-[#94A3B8]">
                  {isAr ? 'الاسم (عربي)' : 'Name (AR)'}
                </span>
                <input
                  type="text"
                  value={draft.nameAr}
                  onChange={(e) => setDraft({ ...draft, nameAr: e.target.value })}
                  placeholder="مثال: إعلانات فيسبوك"
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#94A3B8]">
                  {isAr ? 'الاسم (إنجليزي)' : 'Name (EN)'}
                </span>
                <input
                  type="text"
                  value={draft.nameEn}
                  onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })}
                  placeholder="e.g. Meta Ads"
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] text-[#94A3B8] block">
                  {isAr ? 'التصنيف' : 'Category'}
                </span>
                <Select
                  value={draft.category}
                  onChange={(v) => setDraft({ ...draft, category: v as ExpenseCategory })}
                  options={Object.entries(CATEGORY_LABELS).map(([k, label]) => ({
                    value: k,
                    label: isAr ? label.ar : label.en,
                  }))}
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-[#94A3B8] block">
                  {isAr ? 'دورة الدفع' : 'Billing Cycle'}
                </span>
                <Select
                  value={draft.billingCycle}
                  onChange={(v) =>
                    setDraft({
                      ...draft,
                      billingCycle: v as MonthlyExpenseItem['billingCycle'],
                    })
                  }
                  options={Object.entries(CYCLE_LABELS).map(([k, label]) => ({
                    value: k,
                    label: isAr ? label.ar : label.en,
                  }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-[#94A3B8]">
                  {isAr ? 'المزوّد' : 'Provider'}
                </span>
                <input
                  type="text"
                  value={draft.provider}
                  onChange={(e) => setDraft({ ...draft, provider: e.target.value })}
                  placeholder="Vercel / AWS / ..."
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#94A3B8]">
                  {isAr ? 'التكلفة (ج.م)' : 'Cost (EGP)'}
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={draft.monthlyCostEgp}
                  onChange={(e) => {
                    const egp = Number(e.target.value) || 0;
                    setDraft({
                      ...draft,
                      monthlyCostEgp: egp,
                      monthlyCostUsd: Number((egp / 50).toFixed(2)),
                    });
                  }}
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 num-mono tabular-nums text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#94A3B8]">USD</span>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={draft.monthlyCostUsd}
                  onChange={(e) =>
                    setDraft({ ...draft, monthlyCostUsd: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 num-mono tabular-nums text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </label>
            </div>

            <label className="space-y-1 block">
              <span className="text-[11px] text-[#94A3B8]">
                {isAr ? 'وصف الاستهلاك' : 'Usage Summary'}
              </span>
              <input
                type="text"
                value={isAr ? draft.usageSummaryAr : draft.usageSummaryEn}
                onChange={(e) =>
                  setDraft(
                    isAr
                      ? { ...draft, usageSummaryAr: e.target.value }
                      : { ...draft, usageSummaryEn: e.target.value }
                  )
                }
                placeholder={
                  isAr ? 'تفاصيل الباقة أو الاستهلاك...' : 'Plan tier or usage notes...'
                }
                className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-secondary px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => void handleSaveExpense()}
                className="btn-primary px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'حفظ المصروف' : 'Save Expense'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpensesPage;
