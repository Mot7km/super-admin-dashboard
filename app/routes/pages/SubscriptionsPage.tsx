import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Flame,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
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
  savePlanThunk,
  savePricingMatrixRowThunk,
  triggerWebsiteRevalidateThunk,
  upsertPromoCodeThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import { DataTable, type DataTableColumn } from '../../../src/components/common/table';
import Select from '../../../src/components/ui/Select';
import { SpotlightCard } from '../../../src/components/ui/SpotlightCard';
import { LtrNumber } from '../../../src/components/ui/LtrNumber';
import { lintSubscriptionPlan } from '../../../src/utils/brandComplianceLinter';
import type {
  CohortCampaign,
  PricingMatrixCell,
  PricingMatrixGroupKey,
  PricingMatrixRow,
  SubscriptionPlanConfig,
} from '../../../src/types/superAdmin';

type PlansTabKey = 'plans' | 'founding' | 'matrix';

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
  const storeCohort = useAppSelector((state) => state.superAdmin.cohortCampaign);
  const matrixRows = useAppSelector((state) => state.superAdmin.pricingMatrix);
  const lastRevalidation = useAppSelector((state) => state.superAdmin.lastRevalidation);

  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: PlansTabKey =
    rawTab === 'founding' || rawTab === 'matrix' ? rawTab : 'plans';
  const [draftPlans, setDraftPlans] = useState<Record<string, SubscriptionPlanConfig>>({});
  const [selectedPlanId, setSelectedPlanId] = useState<string>('starter');
  const [draftCohort, setDraftCohort] = useState<CohortCampaign | null>(null);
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
  const selectedPlan = plans.find((p) => p.planId === selectedPlanId) ?? plans[0] ?? null;
  const cohort = draftCohort ?? storeCohort;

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
        title={isAr ? 'الباقات والأسعار' : 'Plans & Pricing'}
        subtitle={
          isAr
            ? 'عدّل أسعار وحدود الباقات، نصوصها بالعربية والإنجليزية، ومصفوفة المقارنة.'
            : 'Edit plan prices, limits, bilingual copy, and the comparison matrix.'
        }
        icon={Tags}
        iconVariant="primary"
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

      {/* Tab 1: Practical Plan Selector + Wide Bilingual Editor */}
      {activeTab === 'plans' && (
        <div className="space-y-5">
          {/* 3-Card Plan Selector Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {plans.map((plan) => {
              const isSelected = selectedPlan?.planId === plan.planId;
              const isDirty = Boolean(draftPlans[plan.planId]);
              return (
                <button
                  key={plan.planId}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.planId)}
                  className={`text-start rounded-2xl p-4 border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#38BDF8] bg-[#106BA3]/16 ring-1 ring-[#38BDF8]/30'
                      : 'surface-card hover:border-[rgba(255,255,255,0.2)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow-latin text-[10px] font-bold text-[#7DD3FC]">
                      {plan.eyebrow ?? plan.planId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isDirty && (
                        <span className="px-1.5 py-0.5 rounded bg-[#FBBF24]/15 border border-[#FBBF24]/35 text-[#FBBF24] text-[10px] font-bold">
                          {isAr ? 'غير محفوظ' : 'Unsaved'}
                        </span>
                      )}
                      {plan.highlight && (
                        <span className="px-1.5 py-0.5 rounded bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#7DD3FC] text-[10px] font-bold">
                          {isAr ? 'مميزة' : 'Featured'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-extrabold text-[#F8FAFC]">
                      {isAr ? plan.nameAr : plan.nameEn}
                    </h2>
                    <p className="text-sm font-black text-[#5EEAD4] font-mono">
                      {plan.monthlyPriceEgp.toLocaleString()} {isAr ? 'ج.م/ش' : 'EGP/mo'}
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] text-[#94A3B8] truncate">
                    {plan.maxBranches} {isAr ? 'فروع' : 'branches'} · {plan.aiImportsPerMonth}{' '}
                    {isAr ? 'استيراد AI' : 'AI imports/mo'} ·{' '}
                    {(plan.featuresAr ?? []).length} {isAr ? 'مزايا' : 'features'}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedPlan && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left Column: Pricing, Limits & Live Preview */}
              <div className="xl:col-span-4 space-y-4">
                <SpotlightCard variant={selectedPlan.highlight ? 'sky' : 'default'}>
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                      <div>
                        <h3 className="text-sm font-bold text-[#F8FAFC]">
                          {isAr ? 'التسعير والحدود' : 'Pricing & Limits'}
                        </h3>
                        <p className="text-[11px] text-[#94A3B8]">{selectedPlan.planId}</p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={Boolean(selectedPlan.highlight)}
                          onChange={(e) =>
                            handlePlanChange(selectedPlan, { highlight: e.target.checked })
                          }
                          className="rounded border-border accent-[#38BDF8]"
                        />
                        <span>{isAr ? 'باقة مميزة' : 'Highlight'}</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'السعر الشهري (ج.م)' : 'Monthly (EGP)'}
                        </span>
                        <input
                          type="number"
                          min={0}
                          disabled={!canEdit}
                          value={selectedPlan.monthlyPriceEgp}
                          onChange={(e) =>
                            handlePlanChange(selectedPlan, {
                              monthlyPriceEgp: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'السعر السنوي (ج.م)' : 'Annual (EGP)'}
                        </span>
                        <input
                          type="number"
                          min={0}
                          disabled={!canEdit}
                          value={selectedPlan.annualPriceEgp}
                          onChange={(e) =>
                            handlePlanChange(selectedPlan, {
                              annualPriceEgp: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'حد الفروع' : 'Max Branches'}
                        </span>
                        <input
                          type="number"
                          min={1}
                          disabled={!canEdit}
                          value={selectedPlan.maxBranches}
                          onChange={(e) =>
                            handlePlanChange(selectedPlan, {
                              maxBranches: Number(e.target.value) || 1,
                            })
                          }
                          className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'استيراد AI / شهر' : 'AI Imports / mo'}
                        </span>
                        <input
                          type="number"
                          min={0}
                          disabled={!canEdit}
                          value={selectedPlan.aiImportsPerMonth}
                          onChange={(e) =>
                            handlePlanChange(selectedPlan, {
                              aiImportsPerMonth: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                        />
                      </label>
                      <label className="space-y-1 col-span-2">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'فرق السعر اليومي المعروض (ج.م)' : 'Displayed Diff / Day (EGP)'}
                        </span>
                        <input
                          type="number"
                          min={0}
                          disabled={!canEdit}
                          value={selectedPlan.diffPerDayEgp ?? 0}
                          onChange={(e) =>
                            handlePlanChange(selectedPlan, {
                              diffPerDayEgp: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                        />
                      </label>
                    </div>
                  </div>
                </SpotlightCard>

                {/* Live Website Card Preview */}
                <div className="surface-card rounded-[20px] p-5 space-y-3">
                  <span className="text-[10px] font-bold eyebrow-latin text-[#7DD3FC]">
                    {isAr ? 'معاينة شكل البطاقة في الموقع' : 'Live Website Card Preview'}
                  </span>
                  <div className="rounded-2xl border border-[#38BDF8]/30 bg-[#060B18] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#F8FAFC]">
                        {isAr ? selectedPlan.nameAr : selectedPlan.nameEn}
                      </span>
                      {(isAr ? selectedPlan.badgeAr : selectedPlan.badgeEn) && (
                        <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#7DD3FC] text-[10px] font-bold">
                          {isAr ? selectedPlan.badgeAr : selectedPlan.badgeEn}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#94A3B8]">
                      {isAr ? selectedPlan.taglineAr : selectedPlan.taglineEn}
                    </p>
                    <p className="text-xl font-black text-[#5EEAD4] font-mono">
                      {selectedPlan.monthlyPriceEgp.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-[#94A3B8]">
                        {isAr ? 'ج.م / شهر' : 'EGP / mo'}
                      </span>
                    </p>
                    <ul className="space-y-1.5 pt-2 border-t border-[rgba(255,255,255,0.08)]">
                      {(isAr ? selectedPlan.featuresAr : selectedPlan.featuresEn ?? [])
                        ?.filter((f) => f.trim().length > 0)
                        .slice(0, 5)
                        .map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-[11px] text-[#CBD5E1]">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Right Column: Wide Bilingual Copy & Feature Bullets */}
              <div className="xl:col-span-8 surface-card rounded-[20px] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                  <div>
                    <h3 className="text-sm font-bold text-[#F8FAFC]">
                      {isAr ? 'نصوص الباقة والمميزات (عربي / إنجليزي)' : 'Bilingual Copy & Features'}
                    </h3>
                    <p className="text-[11px] text-[#94A3B8]">
                      {isAr
                        ? 'عدّل الاسم، الشارة، الوصف، وقائمة المميزات بوضوح لكل لغة.'
                        : 'Edit display names, badges, taglines, and feature bullets side-by-side.'}
                    </p>
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-2">
                      {draftPlans[selectedPlan.planId] && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraftPlans((prev) => {
                              const next = { ...prev };
                              delete next[selectedPlan.planId];
                              return next;
                            })
                          }
                          className="btn-secondary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{isAr ? 'تراجع' : 'Discard'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const cleanedPlan: SubscriptionPlanConfig = {
                            ...selectedPlan,
                            featuresAr: (selectedPlan.featuresAr ?? [])
                              .map((s) => s.trim())
                              .filter(Boolean),
                            featuresEn: (selectedPlan.featuresEn ?? [])
                              .map((s) => s.trim())
                              .filter(Boolean),
                          };
                          const issues = lintSubscriptionPlan(cleanedPlan);
                          const blocking = issues.find((i) => i.severity === 'error');
                          if (blocking) {
                            showToast(isAr ? blocking.messageAr : blocking.messageEn, 'error');
                            return;
                          }
                          await dispatch(savePlanThunk(cleanedPlan));
                          setDraftPlans((prev) => {
                            const next = { ...prev };
                            delete next[selectedPlan.planId];
                            return next;
                          });
                          showToast(
                            isAr
                              ? `تم حفظ باقة ${cleanedPlan.nameAr}`
                              : `Saved ${cleanedPlan.nameEn}`,
                            'success'
                          );
                        }}
                        className="btn-primary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{isAr ? 'حفظ الباقة' : 'Save Plan'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Names, Badges, Taglines Side-by-Side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'اسم الباقة (عربي)' : 'Plan Name (AR)'}
                    </span>
                    <input
                      type="text"
                      dir="rtl"
                      disabled={!canEdit}
                      value={selectedPlan.nameAr}
                      onChange={(e) => handlePlanChange(selectedPlan, { nameAr: e.target.value })}
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'اسم الباقة (إنجليزي)' : 'Plan Name (EN)'}
                    </span>
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={selectedPlan.nameEn}
                      onChange={(e) => handlePlanChange(selectedPlan, { nameEn: e.target.value })}
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'الشارة (عربي - اختياري)' : 'Badge (AR - optional)'}
                    </span>
                    <input
                      type="text"
                      dir="rtl"
                      disabled={!canEdit}
                      value={selectedPlan.badgeAr ?? ''}
                      onChange={(e) => handlePlanChange(selectedPlan, { badgeAr: e.target.value })}
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'الشارة (إنجليزي - اختياري)' : 'Badge (EN - optional)'}
                    </span>
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={selectedPlan.badgeEn ?? ''}
                      onChange={(e) => handlePlanChange(selectedPlan, { badgeEn: e.target.value })}
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'الوصف المختصر (عربي)' : 'Tagline (AR)'}
                    </span>
                    <input
                      type="text"
                      dir="rtl"
                      disabled={!canEdit}
                      value={selectedPlan.taglineAr ?? ''}
                      onChange={(e) => handlePlanChange(selectedPlan, { taglineAr: e.target.value })}
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'الوصف المختصر (إنجليزي)' : 'Tagline (EN)'}
                    </span>
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={selectedPlan.taglineEn ?? ''}
                      onChange={(e) => handlePlanChange(selectedPlan, { taglineEn: e.target.value })}
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                  </label>
                </div>

                {/* Feature Bullets List Builder */}
                <div className="space-y-2.5 pt-2 border-t border-[rgba(255,255,255,0.08)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#F8FAFC]">
                      {isAr ? 'قائمة مميزات الباقة (سطر بسطر)' : 'Plan Feature Bullets'}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          handlePlanChange(selectedPlan, {
                            featuresAr: [...(selectedPlan.featuresAr ?? []), ''],
                            featuresEn: [...(selectedPlan.featuresEn ?? []), ''],
                          })
                        }
                        className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{isAr ? 'إضافة ميزة' : 'Add Feature'}</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {Array.from({
                      length: Math.max(
                        selectedPlan.featuresAr?.length ?? 0,
                        selectedPlan.featuresEn?.length ?? 0
                      ),
                    }).map((_, idx) => {
                      const arList = selectedPlan.featuresAr ?? [];
                      const enList = selectedPlan.featuresEn ?? [];
                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
                        >
                          <input
                            type="text"
                            dir="rtl"
                            disabled={!canEdit}
                            value={arList[idx] ?? ''}
                            placeholder={isAr ? `ميزة ${idx + 1} بالعربية...` : `Feature ${idx + 1} (AR)`}
                            onChange={(e) => {
                              const nextAr = [...arList];
                              nextAr[idx] = e.target.value;
                              handlePlanChange(selectedPlan, { featuresAr: nextAr });
                            }}
                            className="md:col-span-6 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            disabled={!canEdit}
                            value={enList[idx] ?? ''}
                            placeholder={`Feature ${idx + 1} (EN)`}
                            onChange={(e) => {
                              const nextEn = [...enList];
                              nextEn[idx] = e.target.value;
                              handlePlanChange(selectedPlan, { featuresEn: nextEn });
                            }}
                            className="md:col-span-5 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                          />
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                handlePlanChange(selectedPlan, {
                                  featuresAr: arList.filter((_, i) => i !== idx),
                                  featuresEn: enList.filter((_, i) => i !== idx),
                                })
                              }
                              className="md:col-span-1 btn-danger h-9 rounded-xl flex items-center justify-center cursor-pointer"
                              aria-label={isAr ? 'حذف الميزة' : 'Remove feature'}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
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
    </div>
  );
};

export default SubscriptionsPage;
