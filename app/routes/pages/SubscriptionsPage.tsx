import { useEffect, useState } from 'react';
import {
  Calculator,
  Flame,
  Plus,
  RefreshCw,
  Save,
  Table2,
  Tags,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  deletePricingMatrixRowThunk,
  fetchPlansAndConfigThunk,
  fetchPricingCmsThunk,
  saveCohortCampaignThunk,
  savePaymentConfigThunk,
  savePlanThunk,
  savePricingMatrixRowThunk,
  saveRoiSettingsThunk,
  triggerWebsiteRevalidateThunk,
  upsertPromoCodeThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import { DataTable, type DataTableColumn } from '../../../src/components/common/table';
import Tabs from '../../../src/components/ui/Tabs';
import Select from '../../../src/components/ui/Select';
import { SpotlightCard } from '../../../src/components/ui/SpotlightCard';
import { LtrNumber } from '../../../src/components/ui/LtrNumber';
import { lintSubscriptionPlan } from '../../../src/utils/brandComplianceLinter';
import type {
  CohortCampaign,
  PaymentGatewayConfig,
  PricingMatrixCell,
  PricingMatrixGroupKey,
  PricingMatrixRow,
  RoiCalculatorSettings,
  SubscriptionPlanConfig,
} from '../../../src/types/superAdmin';

type PlansTabKey = 'plans' | 'founding' | 'matrix' | 'roi_gateway';

function formatCellLabel(cell: PricingMatrixCell, isAr: boolean): string {
  if (typeof cell === 'boolean') return cell ? '✓' : '—';
  return isAr ? cell.ar : cell.en;
}

const SubscriptionsPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_plans');
  const dispatch = useAppDispatch();

  const storePlans = useAppSelector((state) => state.superAdmin.plans);
  const promos = useAppSelector((state) => state.superAdmin.promoCodes);
  const storeGateway = useAppSelector((state) => state.superAdmin.paymentConfig);
  const storeCohort = useAppSelector((state) => state.superAdmin.cohortCampaign);
  const matrixRows = useAppSelector((state) => state.superAdmin.pricingMatrix);
  const storeRoi = useAppSelector((state) => state.superAdmin.roiSettings);
  const lastRevalidation = useAppSelector((state) => state.superAdmin.lastRevalidation);

  const [activeTab, setActiveTab] = useState<PlansTabKey>('plans');
  const [draftPlans, setDraftPlans] = useState<Record<string, SubscriptionPlanConfig>>({});
  const [draftGateway, setDraftGateway] = useState<PaymentGatewayConfig | null>(null);
  const [draftCohort, setDraftCohort] = useState<CohortCampaign | null>(null);
  const [draftRoi, setDraftRoi] = useState<RoiCalculatorSettings | null>(null);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState(30);

  const [newRowGroup, setNewRowGroup] = useState<PricingMatrixGroupKey>('menu_ai');
  const [newRowAr, setNewRowAr] = useState('');
  const [newRowEn, setNewRowEn] = useState('');
  const [newRowFreeMode, setNewRowFreeMode] = useState<'yes' | 'no' | 'text'>('no');
  const [newRowStarterMode, setNewRowStarterMode] = useState<'yes' | 'no' | 'text'>('yes');
  const [newRowProMode, setNewRowProMode] = useState<'yes' | 'no' | 'text'>('yes');
  const [newRowCustomAr, setNewRowCustomAr] = useState('');
  const [newRowCustomEn, setNewRowCustomEn] = useState('');

  useEffect(() => {
    void dispatch(fetchPlansAndConfigThunk());
    void dispatch(fetchPricingCmsThunk());
  }, [dispatch]);

  const plans = storePlans.map((p) => draftPlans[p.planId] ?? p);
  const gateway = draftGateway ?? storeGateway;
  const cohort = draftCohort ?? storeCohort;
  const roi = draftRoi ?? storeRoi;

  const handlePlanChange = (plan: SubscriptionPlanConfig, patch: Partial<SubscriptionPlanConfig>) => {
    setDraftPlans((prev) => ({
      ...prev,
      [plan.planId]: { ...plan, ...patch },
    }));
  };

  const handlePublishPricing = async () => {
    const res = await dispatch(
      triggerWebsiteRevalidateThunk({
        tags: ['site:pricing'],
        paths: ['/pricing', '/'],
      })
    );
    if (triggerWebsiteRevalidateThunk.fulfilled.match(res)) {
      showToast(
        isAr
          ? 'تم نشر وتحديث كاش صفحة الأسعار وFounding 30 على الموقع الحي'
          : 'Revalidated site:pricing & /pricing on live site',
        'success'
      );
    }
  };

  const remainingSpots = cohort ? Math.max(0, cohort.maxSpots - cohort.claimedSpots) : 0;
  const cohortProgress = cohort
    ? Math.min(100, Math.round((cohort.claimedSpots / Math.max(1, cohort.maxSpots)) * 100))
    : 0;

  const matrixColumns: DataTableColumn<PricingMatrixRow>[] = [
    {
      id: 'group',
      header: isAr ? 'المجموعة' : 'Group',
      accessorKey: 'groupKey',
      sortable: true,
      minWidth: '130px',
      cell: ({ row }) => (
        <LtrNumber variant="mono" className="text-[11px] text-[#7DD3FC]">
          {row.groupKey}
        </LtrNumber>
      ),
    },
    {
      id: 'label',
      header: isAr ? 'البند (AR / EN)' : 'Feature (AR / EN)',
      accessorKey: 'labelAr',
      sortable: true,
      minWidth: '220px',
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-[#F8FAFC]">{row.labelAr}</p>
          <p className="text-[11px] text-[#94A3B8]">{row.labelEn}</p>
        </div>
      ),
    },
    {
      id: 'free',
      header: 'Free',
      align: 'center',
      cell: ({ row }) => (
        <span className="font-semibold text-[#CBD5E1]">{formatCellLabel(row.free, isAr)}</span>
      ),
    },
    {
      id: 'starter',
      header: 'Starter',
      align: 'center',
      cell: ({ row }) => (
        <span className="font-semibold text-[#7DD3FC]">{formatCellLabel(row.starter, isAr)}</span>
      ),
    },
    {
      id: 'proBrand',
      header: 'Pro Brand',
      align: 'center',
      cell: ({ row }) => (
        <span className="font-semibold text-[#F3D98B]">{formatCellLabel(row.proBrand, isAr)}</span>
      ),
    },
    ...(canEdit
      ? [
          {
            id: 'action',
            header: isAr ? 'إجراء' : 'Action',
            align: 'end' as const,
            cell: ({ row }: { row: PricingMatrixRow }) => (
              <button
                type="button"
                onClick={async () => {
                  await dispatch(deletePricingMatrixRowThunk(row.id));
                  showToast(isAr ? 'تم حذف الصف' : 'Matrix row deleted', 'info');
                }}
                className="btn-danger inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                aria-label={isAr ? 'حذف' : 'Delete'}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'الباقات، عرض Founding 30، وحاسبة العائد' : 'Plans, Founding 30 & Pricing CMS'}
        subtitle={
          isAr
            ? 'إدارة حدود الباقات، عدّاد Founding 30 الحي، مصفوفة المقارنة، وROI Calculator على mot7km.store'
            : 'Manage pricing tiers, live Founding 30 counter, comparison matrix, ROI & InstaPay settings'
        }
        icon={Tags}
        iconVariant="gold"
        badges={[
          ...(cohort
            ? [
                {
                  text: `Founding 30: ${cohort.claimedSpots}/${cohort.maxSpots}`,
                  variant: cohort.isActive ? ('gold' as const) : ('warning' as const),
                  isLive: cohort.isActive,
                },
              ]
            : []),
        ]}
      >
        {canEdit && (
          <button
            type="button"
            onClick={() => void handlePublishPricing()}
            className="btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>
              {isAr ? 'نشر وتحديث الموقع الحي (site:pricing)' : 'Publish & Revalidate site:pricing'}
            </span>
          </button>
        )}
      </PageHeader>

      {lastRevalidation && lastRevalidation.tags.includes('site:pricing') && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            {isAr
              ? `آخر تحديث لكاش التسعير (${lastRevalidation.tags.join(', ')}) تم بنجاح`
              : `Last revalidation (${lastRevalidation.tags.join(', ')}) succeeded`}
          </span>
          <span className="font-mono text-[11px]">
            {new Date(lastRevalidation.timestamp).toLocaleTimeString()}
          </span>
        </div>
      )}

      <Tabs<PlansTabKey>
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          { key: 'plans', label: isAr ? 'الباقات والأسعار' : 'Plans & Copy', icon: Tags },
          { key: 'founding', label: isAr ? 'حملة Founding 30 والأكواد' : 'Founding 30 & Promos', icon: Flame },
          { key: 'matrix', label: isAr ? 'مصفوفة المقارنة' : 'Comparison Matrix', icon: Table2 },
          { key: 'roi_gateway', label: isAr ? 'حاسبة ROI وإنستاباي' : 'ROI & InstaPay', icon: Calculator },
        ]}
      />

      {/* Tab 1: 3 Plans + CMS Copy */}
      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const isPro = plan.planId === 'pro_brand';
            return (
              <SpotlightCard
                key={plan.planId}
                variant={isPro ? 'gold' : plan.planId === 'starter' ? 'sky' : 'default'}
              >
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span
                        className={`eyebrow-latin text-[10px] font-bold ${
                          isPro ? 'text-[#F3D98B]' : 'text-[#7DD3FC]'
                        }`}
                      >
                        {plan.eyebrow ?? plan.planId}
                      </span>
                      <h2
                        className={`text-base font-extrabold ${
                          isPro ? 'text-gradient-gold' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {isAr ? plan.nameAr : plan.nameEn}
                      </h2>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#CBD5E1] cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={Boolean(plan.highlight)}
                        onChange={(e) => handlePlanChange(plan, { highlight: e.target.checked })}
                        className="rounded border-border"
                      />
                      <span>{isAr ? 'مميزة' : 'Highlight'}</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'شهري (ج.م)' : 'Monthly (EGP)'}
                      </span>
                      <input
                        type="number"
                        disabled={!canEdit}
                        value={plan.monthlyPriceEgp}
                        onChange={(e) =>
                          handlePlanChange(plan, { monthlyPriceEgp: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 num-mono text-[#F8FAFC]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'سنوي (ج.م)' : 'Annual (EGP)'}
                      </span>
                      <input
                        type="number"
                        disabled={!canEdit}
                        value={plan.annualPriceEgp}
                        onChange={(e) =>
                          handlePlanChange(plan, { annualPriceEgp: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 num-mono text-[#F8FAFC]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'سعر Founding 30' : 'Founding Monthly'}
                      </span>
                      <input
                        type="number"
                        disabled={!canEdit}
                        value={plan.foundingMonthlyEgp ?? 0}
                        onChange={(e) =>
                          handlePlanChange(plan, { foundingMonthlyEgp: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 num-mono text-[#F3D98B]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'فرق يومي (ج.م)' : 'Diff / Day'}
                      </span>
                      <input
                        type="number"
                        disabled={!canEdit}
                        value={plan.diffPerDayEgp ?? 0}
                        onChange={(e) =>
                          handlePlanChange(plan, { diffPerDayEgp: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 num-mono text-[#F8FAFC]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'حد الفروع' : 'Max Branches'}
                      </span>
                      <input
                        type="number"
                        disabled={!canEdit}
                        value={plan.maxBranches}
                        onChange={(e) =>
                          handlePlanChange(plan, { maxBranches: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 num-mono text-[#F8FAFC]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'استيراد AI/شهر' : 'AI Imports/mo'}
                      </span>
                      <input
                        type="number"
                        disabled={!canEdit}
                        value={plan.aiImportsPerMonth}
                        onChange={(e) =>
                          handlePlanChange(plan, { aiImportsPerMonth: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 num-mono text-[#F8FAFC]"
                      />
                    </label>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="space-y-1 block">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'الوصف المختصر (AR)' : 'Tagline (AR)'}
                      </span>
                      <input
                        type="text"
                        dir="rtl"
                        disabled={!canEdit}
                        value={plan.taglineAr ?? ''}
                        onChange={(e) => handlePlanChange(plan, { taglineAr: e.target.value })}
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 text-[#F8FAFC]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'الوصف المختصر (EN)' : 'Tagline (EN)'}
                      </span>
                      <input
                        type="text"
                        dir="ltr"
                        disabled={!canEdit}
                        value={plan.taglineEn ?? ''}
                        onChange={(e) => handlePlanChange(plan, { taglineEn: e.target.value })}
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 text-[#F8FAFC]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'المميزات بالعربية (سطر لكل ميزة)' : 'Features AR (1 per line)'}
                      </span>
                      <textarea
                        rows={3}
                        dir="rtl"
                        disabled={!canEdit}
                        value={(plan.featuresAr ?? []).join('\n')}
                        onChange={(e) =>
                          handlePlanChange(plan, {
                            featuresAr: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 text-[11px] text-[#F8FAFC]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'المميزات بالإنجليزية (سطر لكل ميزة)' : 'Features EN (1 per line)'}
                      </span>
                      <textarea
                        rows={3}
                        dir="ltr"
                        disabled={!canEdit}
                        value={(plan.featuresEn ?? []).join('\n')}
                        onChange={(e) =>
                          handlePlanChange(plan, {
                            featuresEn: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 text-[11px] text-[#F8FAFC]"
                      />
                    </label>
                  </div>

                  {canEdit && (
                    <button
                      type="button"
                      onClick={async () => {
                        const issues = lintSubscriptionPlan(plan);
                        const blocking = issues.find((i) => i.severity === 'error');
                        if (blocking) {
                          showToast(isAr ? blocking.messageAr : blocking.messageEn, 'error');
                          return;
                        }
                        await dispatch(savePlanThunk(plan));
                        showToast(
                          isAr ? `تم حفظ باقة ${plan.nameAr}` : `Saved ${plan.nameEn}`,
                          'success'
                        );
                      }}
                      className={`w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer ${
                        isPro ? 'btn-vip-gold' : 'btn-primary'
                      }`}
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{isAr ? 'حفظ الباقة' : 'Save Plan'}</span>
                    </button>
                  )}
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      {/* Tab 2: Founding 30 Live Counter & Promo Codes */}
      {activeTab === 'founding' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {cohort && (
            <SpotlightCard variant="gold">
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-[#F3D98B]/14 border border-[#D4AF37]/45 flex items-center justify-center">
                      <Flame className="h-5 w-5 text-[#F3D98B]" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-gradient-gold">
                        {isAr ? 'عدّاد حملة Founding 30 الحي' : 'Live Founding 30 Cohort Counter'}
                      </h2>
                      <p className="text-[11px] text-[#94A3B8]">
                        {isAr
                          ? 'يزيد تلقائياً عند اعتماد طلبات InstaPay ويتوقف عند اكتمال الحد الأقصى'
                          : 'Auto-increments on InstaPay Founding approval & stops when cap is reached'}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#F3D98B]/14 border border-[#D4AF37]/45 text-[#F3D98B] text-xs font-bold">
                    <LtrNumber variant="mono">{remainingSpots}</LtrNumber>{' '}
                    {isAr ? 'متبقي' : 'left'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-[#F8FAFC]">
                    <span>
                      <LtrNumber variant="mono">
                        {cohort.claimedSpots} / {cohort.maxSpots}
                      </LtrNumber>{' '}
                      {isAr ? 'مطعم مؤسس' : 'spots claimed'}
                    </span>
                    <LtrNumber variant="mono" className="text-[#F3D98B]">
                      {cohortProgress}%
                    </LtrNumber>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#050914] border border-[rgba(255,255,255,0.08)] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#D4AF37] via-[#F3D98B] to-[#F8E7B2] transition-all"
                      style={{ width: `${cohortProgress}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'الحد الأقصى' : 'Max Spots'}
                    </span>
                    <input
                      type="number"
                      min={1}
                      disabled={!canEdit}
                      value={cohort.maxSpots}
                      onChange={(e) =>
                        setDraftCohort({ ...cohort, maxSpots: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'المحجوز حالياً (يدوي)' : 'Claimed Spots'}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={cohort.maxSpots}
                      disabled={!canEdit}
                      value={cohort.claimedSpots}
                      onChange={(e) =>
                        setDraftCohort({ ...cohort, claimedSpots: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F3D98B]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'نسبة الخصم %' : 'Discount %'}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      disabled={!canEdit}
                      value={cohort.discountPct}
                      onChange={(e) =>
                        setDraftCohort({ ...cohort, discountPct: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC]"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={cohort.isActive}
                    onChange={(e) => setDraftCohort({ ...cohort, isActive: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span>
                    {isAr
                      ? 'عرض الحملة وشريط الهيرو نشط حالياً على mot7km.store'
                      : 'Founding 30 campaign & pill active on mot7km.store'}
                  </span>
                </label>

                {canEdit && (
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(saveCohortCampaignThunk(cohort));
                      setDraftCohort(null);
                      showToast(
                        isAr
                          ? 'تم حفظ عدّاد Founding 30 وتسجيله في سجل التدقيق'
                          : 'Saved Founding 30 counter & logged audit entry',
                        'success'
                      );
                    }}
                    className="btn-vip-gold min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isAr ? 'حفظ حالة الحملة' : 'Save Campaign State'}</span>
                  </button>
                )}
              </div>
            </SpotlightCard>
          )}

          <div className="surface-card rounded-[20px] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC]">
              {isAr ? 'أكواد الخصم والعروض' : 'Promo Codes'}
            </h2>
            {canEdit && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPromoCode}
                  onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                  placeholder="FOUNDING30"
                  className="flex-1 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-xs num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={newPromoDiscount}
                  onChange={(e) => setNewPromoDiscount(Number(e.target.value))}
                  className="w-20 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-2 text-xs num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newPromoCode.trim()) return;
                    await dispatch(
                      upsertPromoCodeThunk({
                        id: `promo-${Date.now()}`,
                        code: newPromoCode.trim(),
                        discountPercent: newPromoDiscount,
                        maxUses: 100,
                        usedCount: 0,
                        expiresAt: new Date(Date.now() + 60 * 86_400_000).toISOString(),
                        isActive: true,
                      })
                    );
                    setNewPromoCode('');
                    showToast(isAr ? 'تمت إضافة الكود' : 'Promo code added', 'success');
                  }}
                  className="btn-primary px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'إضافة' : 'Add'}
                </button>
              </div>
            )}

            <div className="space-y-2">
              {promos.map((promo) => (
                <div
                  key={promo.id}
                  className="glass-obsidian-recessed flex items-center justify-between p-2.5 text-xs"
                >
                  <div>
                    <LtrNumber
                      variant="mono"
                      className={`font-bold ${
                        promo.code === 'FOUNDING30' ? 'text-[#F3D98B]' : 'text-[#7DD3FC]'
                      }`}
                    >
                      {promo.code}
                    </LtrNumber>{' '}
                    ·{' '}
                    <LtrNumber variant="mono" className="font-bold text-[#F8FAFC]">
                      {promo.discountPercent}%
                    </LtrNumber>
                  </div>
                  <div className="flex items-center gap-3 text-[#94A3B8]">
                    <LtrNumber variant="mono">
                      {promo.usedCount}/{promo.maxUses}
                    </LtrNumber>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={async () => {
                        await dispatch(
                          upsertPromoCodeThunk({
                            ...promo,
                            isActive: !promo.isActive,
                          })
                        );
                      }}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold border cursor-pointer ${
                        promo.isActive
                          ? 'bg-[#14B8A6]/15 border-[#14B8A6]/35 text-[#5EEAD4]'
                          : 'bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.10)] text-[#94A3B8]'
                      }`}
                    >
                      {promo.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'معطّل' : 'Paused'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Pricing Matrix Rows */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          <DataTable
            data={matrixRows}
            columns={matrixColumns}
            keyExtractor={(row) => row.id}
            enableSelection
            stickyFirstColumn
            maxHeight="54dvh"
            mobileCards
            search={{
              placeholder: isAr ? 'بحث في بنود المقارنة...' : 'Search matrix features...',
            }}
            pagination={{ pageSize: 10, pageSizeOptions: [10, 25, 50] }}
          />

          {canEdit && (
            <div className="surface-card rounded-[20px] p-5 space-y-3">
              <h3 className="text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-[#38BDF8]" />
                <span>{isAr ? 'إضافة صف مقارنة جديد' : 'Add Comparison Row'}</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <Select
                  value={newRowGroup}
                  onChange={(val) => setNewRowGroup(val as PricingMatrixGroupKey)}
                  options={[
                    { value: 'menu_ai', label: 'menu_ai' },
                    { value: 'brand_growth', label: 'brand_growth' },
                    { value: 'ops_support', label: 'ops_support' },
                  ]}
                />
                <input
                  type="text"
                  dir="rtl"
                  value={newRowAr}
                  onChange={(e) => setNewRowAr(e.target.value)}
                  placeholder={isAr ? 'عنوان البند بالعربية' : 'Arabic label'}
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newRowEn}
                  onChange={(e) => setNewRowEn(e.target.value)}
                  placeholder={isAr ? 'عنوان البند بالإنجليزية' : 'English label'}
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <Select
                  value={newRowFreeMode}
                  onChange={(val) => setNewRowFreeMode(val as 'yes' | 'no' | 'text')}
                  options={[
                    { value: 'no', label: 'Free: — (false)' },
                    { value: 'yes', label: 'Free: ✓ (true)' },
                    { value: 'text', label: 'Free: Custom text' },
                  ]}
                />
                <Select
                  value={newRowStarterMode}
                  onChange={(val) => setNewRowStarterMode(val as 'yes' | 'no' | 'text')}
                  options={[
                    { value: 'yes', label: 'Starter: ✓ (true)' },
                    { value: 'no', label: 'Starter: — (false)' },
                    { value: 'text', label: 'Starter: Custom text' },
                  ]}
                />
                <Select
                  value={newRowProMode}
                  onChange={(val) => setNewRowProMode(val as 'yes' | 'no' | 'text')}
                  options={[
                    { value: 'yes', label: 'Pro Brand: ✓ (true)' },
                    { value: 'no', label: 'Pro Brand: — (false)' },
                    { value: 'text', label: 'Pro Brand: Custom text' },
                  ]}
                />
              </div>
              {(newRowFreeMode === 'text' || newRowStarterMode === 'text' || newRowProMode === 'text') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <input
                    type="text"
                    dir="rtl"
                    value={newRowCustomAr}
                    onChange={(e) => setNewRowCustomAr(e.target.value)}
                    placeholder={isAr ? 'النص المخصص بالعربية' : 'Custom cell AR'}
                    className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={newRowCustomEn}
                    onChange={(e) => setNewRowCustomEn(e.target.value)}
                    placeholder={isAr ? 'النص المخصص بالإنجليزية' : 'Custom cell EN'}
                    className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={async () => {
                  if (!newRowAr.trim() || !newRowEn.trim()) {
                    showToast(isAr ? 'أدخل العنوان باللغتين' : 'Enter both AR and EN labels', 'error');
                    return;
                  }
                  const toCell = (mode: 'yes' | 'no' | 'text'): PricingMatrixCell =>
                    mode === 'yes'
                      ? true
                      : mode === 'no'
                        ? false
                        : { ar: newRowCustomAr || 'متاح', en: newRowCustomEn || 'Included' };
                  const row: PricingMatrixRow = {
                    id: `mx-${Date.now()}`,
                    groupKey: newRowGroup,
                    labelAr: newRowAr.trim(),
                    labelEn: newRowEn.trim(),
                    free: toCell(newRowFreeMode),
                    starter: toCell(newRowStarterMode),
                    proBrand: toCell(newRowProMode),
                    sortOrder: matrixRows.length + 1,
                  };
                  await dispatch(savePricingMatrixRowThunk(row));
                  setNewRowAr('');
                  setNewRowEn('');
                  showToast(isAr ? 'تمت إضافة الصف للمصفوفة' : 'Matrix row saved', 'success');
                }}
                className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة إلى المصفوفة' : 'Add Row'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: ROI Calculator Settings + Payment Gateway */}
      {activeTab === 'roi_gateway' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {roi && (
            <div className="surface-card rounded-[20px] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                <Calculator className="h-4 w-4 text-[#38BDF8]" />
                <span>{isAr ? 'إعدادات حاسبة العائد (ROI Calculator)' : 'ROI Calculator Settings'}</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#94A3B8]">
                    {isAr ? 'نسبة عمولة منصات التوصيل %' : 'Default Aggregator Commission %'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    disabled={!canEdit}
                    value={roi.defaultCommissionPct}
                    onChange={(e) =>
                      setDraftRoi({ ...roi, defaultCommissionPct: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#94A3B8]">
                    {isAr ? 'تكلفة إعادة الطباعة السنوية (ج.م)' : 'Annual Reprint Cost (EGP)'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEdit}
                    value={roi.reprintAnnualCostEgp}
                    onChange={(e) =>
                      setDraftRoi({ ...roi, reprintAnnualCostEgp: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
              </div>
              <label className="space-y-1 block text-xs">
                <span className="text-[11px] text-[#94A3B8]">
                  {isAr ? 'شرائح متوسط الفاتورة (مفصولة بفاصلة)' : 'Ticket Presets (comma separated)'}
                </span>
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEdit}
                  value={roi.ticketPresets.join(', ')}
                  onChange={(e) =>
                    setDraftRoi({
                      ...roi,
                      ticketPresets: e.target.value
                        .split(',')
                        .map((n) => Number(n.trim()))
                        .filter((n) => Number.isFinite(n) && n > 0),
                    })
                  }
                  className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </label>
              {canEdit && (
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(saveRoiSettingsThunk(roi));
                    setDraftRoi(null);
                    showToast(
                      isAr ? 'تم حفظ إعدادات حاسبة العائد' : 'ROI settings saved',
                      'success'
                    );
                  }}
                  className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isAr ? 'حفظ إعدادات ROI' : 'Save ROI Settings'}</span>
                </button>
              )}
            </div>
          )}

          {gateway && (
            <div className="surface-card rounded-[20px] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'إعدادات الدفع اليدوي (InstaPay)' : 'Manual Payment Gateway Config'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#94A3B8]">InstaPay Number</span>
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!canEdit}
                    value={gateway.instaPayNumber}
                    onChange={(e) =>
                      setDraftGateway({ ...gateway, instaPayNumber: e.target.value })
                    }
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#94A3B8]">Support WhatsApp</span>
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!canEdit}
                    value={gateway.supportWhatsapp}
                    onChange={(e) =>
                      setDraftGateway({ ...gateway, supportWhatsapp: e.target.value })
                    }
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(savePaymentConfigThunk(gateway));
                    showToast(
                      isAr ? 'تم تحديث إعدادات الدفع' : 'Payment config saved',
                      'success'
                    );
                  }}
                  className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isAr ? 'حفظ الإعدادات' : 'Save Config'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SubscriptionsPage;
