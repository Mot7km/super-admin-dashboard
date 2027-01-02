import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Flame,
  Gift,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Store,
  Tag,
  Tags,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  deleteCustomOfferThunk,
  deletePricingMatrixRowThunk,
  fetchCustomOffersThunk,
  fetchPlansAndConfigThunk,
  fetchPricingCmsThunk,
  fetchTenantsThunk,
  saveCohortCampaignThunk,
  savePlanThunk,
  savePricingMatrixRowThunk,
  triggerWebsiteRevalidateThunk,
  upsertCustomOfferThunk,
  upsertPromoCodeThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import { LtrNumber } from '../../../src/components/ui/LtrNumber';
import { lintSubscriptionPlan } from '../../../src/utils/brandComplianceLinter';
import type {
  CohortCampaign,
  CustomOfferItem,
  CustomOfferType,
  PricingMatrixCell,
  PricingMatrixGroupKey,
  PricingMatrixRow,
  PromoCodeItem,
  SubscriptionPlanConfig,
} from '../../../src/types/superAdmin';

type PlansTabKey = 'plans' | 'founding' | 'matrix';

function formatCellLabel(cell: PricingMatrixCell, isAr: boolean): string {
  if (typeof cell === 'boolean') return cell ? '✓' : '—';
  return isAr ? cell.ar : cell.en;
}

const INPUT_CLS =
  'w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]';

const SubscriptionsPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_plans');
  const dispatch = useAppDispatch();

  const storePlans = useAppSelector((state) => state.superAdmin.plans);
  const promos = useAppSelector((state) => state.superAdmin.promoCodes);
  const customOffers = useAppSelector((state) => state.superAdmin.customOffers);
  const tenants = useAppSelector((state) => state.superAdmin.tenants);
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
  const [promoSearch, setPromoSearch] = useState('');
  const [promoFilter, setPromoFilter] = useState<'all' | 'active' | 'paused' | 'expired'>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const [promoDraft, setPromoDraft] = useState<PromoCodeItem>(() => ({
    id: '',
    code: '',
    discountPercent: 25,
    maxUses: 100,
    usedCount: 0,
    expiresAt: new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10),
    isActive: true,
  }));
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [tenantPickerSearch, setTenantPickerSearch] = useState('');
  const [offerDraft, setOfferDraft] = useState<CustomOfferItem>(() => ({
    id: '',
    titleEn: '',
    titleAr: '',
    offerType: 'percentage_discount',
    value: 25,
    targetPlanId: 'pro_brand',
    targetScope: 'selected_tenants',
    targetTenantIds: [],
    expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
    isActive: true,
    notes: '',
    createdAt: new Date().toISOString(),
  }));

  const [newRowGroup, setNewRowGroup] = useState<PricingMatrixGroupKey>('menu_ai');
  const [newRowAr, setNewRowAr] = useState('');
  const [newRowEn, setNewRowEn] = useState('');
  const [newRowFreeMode, setNewRowFreeMode] = useState<'yes' | 'no' | 'text'>('no');
  const [newRowStarterMode, setNewRowStarterMode] = useState<'yes' | 'no' | 'text'>('yes');
  const [newRowProMode, setNewRowProMode] = useState<'yes' | 'no' | 'text'>('yes');
  const [newRowCustomAr, setNewRowCustomAr] = useState('');
  const [newRowCustomEn, setNewRowCustomEn] = useState('');
  const [matrixSearch, setMatrixSearch] = useState('');

  useEffect(() => {
    void dispatch(fetchPlansAndConfigThunk());
    void dispatch(fetchPricingCmsThunk());
    void dispatch(fetchCustomOffersThunk());
    if (tenants.length === 0) {
      void dispatch(fetchTenantsThunk({}));
    }
  }, [dispatch, tenants.length]);

  const plans = storePlans.map((p) => draftPlans[p.planId] ?? p);
  const selectedPlan = plans.find((p) => p.planId === selectedPlanId) ?? plans[0] ?? null;
  const cohort = draftCohort ?? storeCohort;

  const activePromosCount = useMemo(
    () =>
      promos.filter(
        (p) => p.isActive && new Date(p.expiresAt).getTime() >= nowMs
      ).length,
    [promos, nowMs]
  );
  const totalPromoRedemptions = useMemo(
    () => promos.reduce((s, p) => s + p.usedCount, 0),
    [promos]
  );
  const topPromo = useMemo(
    () =>
      promos.length > 0
        ? [...promos].sort((a, b) => b.usedCount - a.usedCount)[0]
        : null,
    [promos]
  );
  const filteredPromos = useMemo(() => {
    const q = promoSearch.trim().toLowerCase();
    return promos.filter((p) => {
      const isExpired = new Date(p.expiresAt).getTime() < nowMs;
      if (promoFilter === 'active' && (!p.isActive || isExpired)) return false;
      if (promoFilter === 'paused' && (p.isActive || isExpired)) return false;
      if (promoFilter === 'expired' && !isExpired) return false;
      if (!q) return true;
      return p.code.toLowerCase().includes(q);
    });
  }, [promos, promoSearch, promoFilter, nowMs]);

  const openNewPromoModal = () => {
    setPromoDraft({
      id: '',
      code: '',
      discountPercent: 25,
      maxUses: 100,
      usedCount: 0,
      expiresAt: new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10),
      isActive: true,
    });
    setPromoModalOpen(true);
  };

  const openEditPromoModal = (promo: PromoCodeItem) => {
    setPromoDraft({
      ...promo,
      expiresAt: promo.expiresAt.slice(0, 10),
    });
    setPromoModalOpen(true);
  };

  const handleCopyPromo = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showToast(isAr ? `تم نسخ الكود ${code}` : `Copied ${code}`, 'info');
      setTimeout(() => setCopiedCode(null), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  const filteredPickerTenants = useMemo(() => {
    const q = tenantPickerSearch.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (t) =>
        t.businessName.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        t.ownerPhone.includes(q) ||
        t.slug.toLowerCase().includes(q)
    );
  }, [tenants, tenantPickerSearch]);

  const openNewOfferModal = () => {
    setTenantPickerSearch('');
    setOfferDraft({
      id: '',
      titleEn: '',
      titleAr: '',
      offerType: 'percentage_discount',
      value: 25,
      targetPlanId: 'pro_brand',
      targetScope: 'selected_tenants',
      targetTenantIds: [],
      expiresAt: new Date(nowMs + 30 * 86_400_000).toISOString().slice(0, 10),
      isActive: true,
      notes: '',
      createdAt: new Date(nowMs).toISOString(),
    });
    setOfferModalOpen(true);
  };

  const openEditOfferModal = (offer: CustomOfferItem) => {
    setTenantPickerSearch('');
    setOfferDraft({
      ...offer,
      expiresAt: offer.expiresAt.slice(0, 10),
    });
    setOfferModalOpen(true);
  };

  const formatOfferBadge = (offer: CustomOfferItem) => {
    if (offer.offerType === 'percentage_discount') {
      return isAr ? `خصم ${offer.value}%` : `${offer.value}% Off`;
    }
    if (offer.offerType === 'fixed_price_override') {
      return isAr ? `سعر خاص ${offer.value} ج.م/ش` : `${offer.value} EGP/mo fixed`;
    }
    if (offer.offerType === 'bonus_months') {
      return isAr ? `+${offer.value} شهور مجانية` : `+${offer.value} Bonus Months`;
    }
    return isAr ? `+${offer.value} استيراد AI` : `+${offer.value} AI Imports`;
  };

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

  const filteredMatrixRows = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    if (!q) return matrixRows;
    return matrixRows.filter(
      (row) =>
        row.groupKey.toLowerCase().includes(q) ||
        row.labelAr.toLowerCase().includes(q) ||
        row.labelEn.toLowerCase().includes(q) ||
        formatCellLabel(row.free, isAr).toLowerCase().includes(q) ||
        formatCellLabel(row.starter, isAr).toLowerCase().includes(q) ||
        formatCellLabel(row.proBrand, isAr).toLowerCase().includes(q)
    );
  }, [matrixRows, matrixSearch, isAr]);

  return (
    <div className="space-y-5">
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
            className="btn-primary min-h-[38px] inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>
              {isAr ? 'نشر وتحديث الموقع الحي (site:pricing)' : 'Publish & Revalidate site:pricing'}
            </span>
          </button>
        )}
      </PageHeader>

      {lastRevalidation && lastRevalidation.tags.includes('site:pricing') && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            {isAr
              ? `آخر تحديث لكاش التسعير (${lastRevalidation.tags.join(', ')}) تم بنجاح`
              : `Last revalidation (${lastRevalidation.tags.join(', ')}) succeeded`}
          </span>
          <span className="font-mono text-[11px] tabular-nums">
            {new Date(lastRevalidation.timestamp).toLocaleTimeString()}
          </span>
        </div>
      )}

      {/* Tab 1: Plan Selector + Bilingual Editor */}
      {activeTab === 'plans' && (
        <div className="space-y-4">
          {/* 3-Card Plan Selector Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => {
              const isSelected = selectedPlan?.planId === plan.planId;
              const isDirty = Boolean(draftPlans[plan.planId]);
              return (
                <button
                  key={plan.planId}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.planId)}
                  className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#38BDF8]/60 bg-[#0B152D]'
                      : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow-latin text-[10px] font-bold text-[#7DD3FC]">
                      {plan.eyebrow ?? plan.planId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isDirty && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FBBF24]/15 text-[#FBBF24] text-[10px] font-semibold">
                          {isAr ? 'غير محفوظ' : 'Unsaved'}
                        </span>
                      )}
                      {plan.highlight && (
                        <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#7DD3FC] text-[10px] font-semibold">
                          {isAr ? 'مميزة' : 'Featured'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-extrabold text-[#F8FAFC]">
                      {isAr ? plan.nameAr : plan.nameEn}
                    </h2>
                    <p className="text-sm font-extrabold text-[#5EEAD4] tabular-nums">
                      {plan.monthlyPriceEgp.toLocaleString()}{' '}
                      <span className="text-[11px] font-medium text-[#94A3B8]">
                        {isAr ? 'ج.م/ش' : 'EGP/mo'}
                      </span>
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] text-[#94A3B8] truncate tabular-nums">
                    {plan.maxBranches} {isAr ? 'فروع' : 'branches'} · {plan.aiImportsPerMonth}{' '}
                    {isAr ? 'استيراد AI' : 'AI imports/mo'} ·{' '}
                    {(plan.featuresAr ?? []).length} {isAr ? 'مزايا' : 'features'}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedPlan && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              {/* Left Column: Pricing, Limits & Live Preview */}
              <div className="xl:col-span-4 space-y-4">
                <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                    <div>
                      <h3 className="text-sm font-bold text-[#F8FAFC]">
                        {isAr ? 'التسعير والحدود' : 'Pricing & Limits'}
                      </h3>
                      <p className="text-[11px] text-[#94A3B8] font-mono">{selectedPlan.planId}</p>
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
                        className={`${INPUT_CLS} num-mono tabular-nums`}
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
                        className={`${INPUT_CLS} num-mono tabular-nums`}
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
                        className={`${INPUT_CLS} num-mono tabular-nums`}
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
                        className={`${INPUT_CLS} num-mono tabular-nums`}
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
                        className={`${INPUT_CLS} num-mono tabular-nums`}
                      />
                    </label>
                  </div>
                </div>

                {/* Live Website Card Preview */}
                <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3">
                  <div className="pb-2 border-b border-[rgba(255,255,255,0.08)]">
                    <span className="text-[10px] font-bold eyebrow-latin text-[#7DD3FC]">
                      {isAr ? 'معاينة شكل البطاقة في الموقع' : 'Live Website Card Preview'}
                    </span>
                  </div>
                  <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#F8FAFC]">
                        {isAr ? selectedPlan.nameAr : selectedPlan.nameEn}
                      </span>
                      {(isAr ? selectedPlan.badgeAr : selectedPlan.badgeEn) && (
                        <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#7DD3FC] text-[10px] font-semibold">
                          {isAr ? selectedPlan.badgeAr : selectedPlan.badgeEn}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#94A3B8]">
                      {isAr ? selectedPlan.taglineAr : selectedPlan.taglineEn}
                    </p>
                    <p className="text-xl font-extrabold text-[#5EEAD4] tabular-nums">
                      {selectedPlan.monthlyPriceEgp.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-[#94A3B8]">
                        {isAr ? 'ج.م / شهر' : 'EGP / mo'}
                      </span>
                    </p>
                    <ul className="space-y-1.5 pt-2 border-t border-[rgba(255,255,255,0.06)]">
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
              <div className="xl:col-span-8 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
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
                          className="btn-secondary min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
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
                        className="btn-primary min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold cursor-pointer"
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
                      className={INPUT_CLS}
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
                      className={INPUT_CLS}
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
                      className={INPUT_CLS}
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
                      className={INPUT_CLS}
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
                      className={INPUT_CLS}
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
                      className={INPUT_CLS}
                    />
                  </label>
                </div>

                {/* Feature Bullets List Builder */}
                <div className="space-y-2.5 pt-3 border-t border-[rgba(255,255,255,0.08)]">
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
                        className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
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
                            className={`md:col-span-6 ${INPUT_CLS}`}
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
                            className={`md:col-span-5 ${INPUT_CLS}`}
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
                              className="md:col-span-1 btn-danger h-8 rounded-lg flex items-center justify-center cursor-pointer"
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

      {/* Tab 2: Offers & Promo Codes Hub */}
      {activeTab === 'founding' && (
        <div className="space-y-4">
          {/* Offers KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setPromoFilter(promoFilter === 'active' ? 'all' : 'active')}
              className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                promoFilter === 'active'
                  ? 'border-[#38BDF8]/55 bg-[#0B152D]'
                  : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">{isAr ? 'العروض النشطة' : 'Active Offers'}</span>
                <Tag className="h-4 w-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {activePromosCount}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC] tabular-nums">
                  {promos.length} {isAr ? 'كود' : 'total'}
                </span>
              </div>
            </button>

            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'إجمالي الاستخدامات' : 'Total Redemptions'}
                </span>
                <Users className="h-4 w-4 text-[#5EEAD4]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {totalPromoRedemptions}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4]">
                  {isAr ? 'تفعيلات' : 'redemptions'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'أماكن Founding 30 المتبقية' : 'Founding 30 Spots Left'}
                </span>
                <Flame className="h-4 w-4 text-[#F3D98B]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {cohort ? `${remainingSpots}/${cohort.maxSpots}` : '—'}
                </span>
                {cohort && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3D98B]/15 text-[#F3D98B] tabular-nums">
                    -{cohort.discountPct}% ·{' '}
                    {cohort.isActive ? (isAr ? 'نشط' : 'Live') : isAr ? 'متوقف' : 'Paused'}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'أكثر كود استخداماً' : 'Top Promo Code'}
                </span>
                <Percent className="h-4 w-4 text-[#7DD3FC]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-lg font-extrabold text-[#F8FAFC] font-mono truncate">
                  {topPromo ? topPromo.code : '—'}
                </span>
                {topPromo && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC] tabular-nums shrink-0">
                    {topPromo.usedCount}/{topPromo.maxUses} (-{topPromo.discountPercent}%)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Founding 30 Cohort Campaign (5 cols) */}
            {cohort && (
              <div className="lg:col-span-5 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-[#F3D98B]" />
                    <h2 className="text-sm font-bold text-[#F8FAFC]">
                      {isAr ? 'حملة Founding 30 المؤقتة' : 'Founding 30 Cohort Campaign'}
                    </h2>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#F3D98B]/15 text-[#F3D98B] text-[11px] font-semibold tabular-nums">
                    {remainingSpots} {isAr ? 'متبقي' : 'left'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-[#F8FAFC] tabular-nums">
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
                  <div className="h-2 w-full rounded-full bg-[#050914] overflow-hidden">
                    <div
                      className="h-full bg-[#F3D98B] transition-all"
                      style={{ width: `${cohortProgress}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-xs">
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
                        setDraftCohort({ ...cohort, maxSpots: Number(e.target.value) || 1 })
                      }
                      className={`${INPUT_CLS} num-mono tabular-nums`}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      {isAr ? 'المحجوز' : 'Claimed'}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={cohort.maxSpots}
                      disabled={!canEdit}
                      value={cohort.claimedSpots}
                      onChange={(e) =>
                        setDraftCohort({ ...cohort, claimedSpots: Number(e.target.value) || 0 })
                      }
                      className={`${INPUT_CLS} num-mono tabular-nums text-[#F3D98B]`}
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
                        setDraftCohort({ ...cohort, discountPct: Number(e.target.value) || 1 })
                      }
                      className={`${INPUT_CLS} num-mono tabular-nums`}
                    />
                  </label>
                </div>

                {/* Live Discount Price Impact Preview */}
                <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#050914] p-3 space-y-1.5 text-xs">
                  <span className="text-[10px] font-bold eyebrow-latin text-[#F3D98B] block">
                    {isAr ? 'معاينة الأسعار بعد الخصم' : 'Price Impact Preview'}
                  </span>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                    {plans
                      .filter((p) => p.monthlyPriceEgp > 0)
                      .map((p) => {
                        const discounted = Math.round(
                          p.monthlyPriceEgp * (1 - cohort.discountPct / 100)
                        );
                        return (
                          <div key={p.planId} className="flex items-center gap-1.5">
                            <span className="text-[#94A3B8]">{isAr ? p.nameAr : p.nameEn}:</span>
                            <span className="line-through text-[#64748B] font-mono">
                              {p.monthlyPriceEgp}
                            </span>
                            <span className="font-bold text-[#F3D98B] font-mono">
                              {discounted} {isAr ? 'ج.م' : 'EGP'}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={cohort.isActive}
                    onChange={(e) => setDraftCohort({ ...cohort, isActive: e.target.checked })}
                    className="rounded border-border accent-[#D4AF37]"
                  />
                  <span>
                    {isAr
                      ? 'عرض الحملة وشريط الهيرو نشط على mot7km.store'
                      : 'Campaign & hero pill active on mot7km.store'}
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
                          ? 'تم حفظ حالة الحملة وتسجيلها في سجل التدقيق'
                          : 'Saved campaign state & logged audit entry',
                        'success'
                      );
                    }}
                    className="btn-vip-gold min-h-[38px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isAr ? 'حفظ حالة الحملة' : 'Save Campaign State'}</span>
                  </button>
                )}
              </div>
            )}

            {/* Right: Full Offers & Promo Codes Manager (7 cols) */}
            <div className="lg:col-span-7 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <div>
                  <h2 className="text-sm font-bold text-[#F8FAFC]">
                    {isAr ? 'إدارة أكواد الخصم والعروض' : 'Offers & Promo Codes Manager'}
                  </h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    {isAr
                      ? 'أنشئ وعدّل أي عرض مع تحديد نسبة الخصم، الحد الأقصى للاستخدام، وتاريخ الانتهاء.'
                      : 'Create and edit promo offers with discount %, usage cap, and expiry date.'}
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={openNewPromoModal}
                    className="btn-primary min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isAr ? 'عرض / كود جديد' : 'New Promo Code'}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="h-3.5 w-3.5 text-[#64748B] absolute top-1/2 -translate-y-1/2 inset-s-3 pointer-events-none" />
                  <input
                    type="text"
                    value={promoSearch}
                    onChange={(e) => setPromoSearch(e.target.value)}
                    placeholder={isAr ? 'بحث بالكود...' : 'Search promo code...'}
                    className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-8 pe-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <SegmentedControl<'all' | 'active' | 'paused' | 'expired'>
                  selectedValue={promoFilter}
                  onChange={setPromoFilter}
                  options={[
                    { value: 'all', label: isAr ? 'الكل' : 'All' },
                    { value: 'active', label: isAr ? 'نشط' : 'Active' },
                    { value: 'paused', label: isAr ? 'موقوف' : 'Paused' },
                    { value: 'expired', label: isAr ? 'منتهي' : 'Expired' },
                  ]}
                />
              </div>

              {canEdit && promoModalOpen && (
                <div className="rounded-lg border border-[#38BDF8]/35 bg-[#050914] p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-[#F8FAFC]">
                      {promoDraft.id
                        ? isAr
                          ? `تعديل كود الخصم (${promoDraft.code})`
                          : `Edit Promo (${promoDraft.code})`
                        : isAr
                          ? 'إضافة كود خصم جديد'
                          : 'New Promo Code'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPromoModalOpen(false)}
                      className="btn-secondary h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer"
                      aria-label={isAr ? 'إغلاق' : 'Close'}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'كود الخصم' : 'Promo Code'}
                      </span>
                      <input
                        type="text"
                        dir="ltr"
                        value={promoDraft.code}
                        onChange={(e) =>
                          setPromoDraft({ ...promoDraft, code: e.target.value.toUpperCase() })
                        }
                        placeholder="RAMADAN27"
                        className={`${INPUT_CLS} font-mono`}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'نسبة الخصم %' : 'Discount %'}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={promoDraft.discountPercent}
                        onChange={(e) =>
                          setPromoDraft({
                            ...promoDraft,
                            discountPercent: Number(e.target.value) || 1,
                          })
                        }
                        className={`${INPUT_CLS} num-mono tabular-nums`}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'الحد الأقصى' : 'Max Uses'}
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={promoDraft.maxUses}
                        onChange={(e) =>
                          setPromoDraft({ ...promoDraft, maxUses: Number(e.target.value) || 1 })
                        }
                        className={`${INPUT_CLS} num-mono tabular-nums`}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'تاريخ الانتهاء' : 'Expiry Date'}
                      </span>
                      <input
                        type="date"
                        value={promoDraft.expiresAt}
                        onChange={(e) => setPromoDraft({ ...promoDraft, expiresAt: e.target.value })}
                        className={`${INPUT_CLS} num-mono tabular-nums`}
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#CBD5E1] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={promoDraft.isActive}
                        onChange={(e) => setPromoDraft({ ...promoDraft, isActive: e.target.checked })}
                        className="rounded border-border accent-[#38BDF8]"
                      />
                      <span>{isAr ? 'الكود نشط ومتاح للتفعيل' : 'Promo code is active'}</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPromoModalOpen(false)}
                        className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        disabled={!promoDraft.code.trim()}
                        onClick={async () => {
                          await dispatch(
                            upsertPromoCodeThunk({
                              ...promoDraft,
                              id: promoDraft.id || `promo-${Date.now()}`,
                              code: promoDraft.code.trim(),
                              expiresAt: new Date(promoDraft.expiresAt).toISOString(),
                            })
                          );
                          setPromoModalOpen(false);
                          showToast(
                            promoDraft.id
                              ? isAr
                                ? 'تم تحديث العرض'
                                : 'Promo updated'
                              : isAr
                                ? 'تمت إضافة العرض'
                                : 'Promo added',
                            'success'
                          );
                        }}
                        className="btn-primary px-3.5 py-1.5 rounded-lg text-xs font-bold disabled:opacity-45 cursor-pointer"
                      >
                        {isAr ? 'حفظ الكود' : 'Save Promo'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {filteredPromos.length === 0 ? (
                <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#050914]/60 p-8 text-center text-xs text-[#94A3B8]">
                  {isAr ? 'لا توجد عروض مطابقة للفلتر الحالي' : 'No promo codes match this filter'}
                </div>
              ) : (
                <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                  {filteredPromos.map((promo) => {
                    const isExpired = new Date(promo.expiresAt).getTime() < nowMs;
                    const usagePct = Math.min(
                      100,
                      Math.round((promo.usedCount / Math.max(1, promo.maxUses)) * 100)
                    );
                    const daysLeft = Math.ceil(
                      (new Date(promo.expiresAt).getTime() - nowMs) / 86_400_000
                    );

                    return (
                      <div key={promo.id} className="py-2.5 first:pt-1 last:pb-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleCopyPromo(promo.code)}
                              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#7DD3FC] hover:underline cursor-pointer"
                              title={isAr ? 'نسخ الكود' : 'Copy code'}
                            >
                              <span>{promo.code}</span>
                              {copiedCode === promo.code ? (
                                <Check className="h-3 w-3 text-[#34D399]" />
                              ) : (
                                <Copy className="h-3 w-3 opacity-65" />
                              )}
                            </button>
                            <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#7DD3FC] text-[10px] font-bold font-mono tabular-nums">
                              -{promo.discountPercent}%
                            </span>
                            {isExpired ? (
                              <span className="px-2 py-0.5 rounded-full bg-[#F43F5E]/15 text-[#FDA4AF] text-[10px] font-semibold">
                                {isAr ? 'منتهي' : 'Expired'}
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#94A3B8] tabular-nums">
                                {isAr ? `ينتهي خلال ${daysLeft} ي` : `Expires in ${daysLeft}d`}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openEditPromoModal(promo)}
                                className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>{isAr ? 'تعديل' : 'Edit'}</span>
                              </button>
                            )}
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
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                                promo.isActive
                                  ? 'bg-[#14B8A6]/15 border-[#14B8A6]/35 text-[#5EEAD4]'
                                  : 'bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.10)] text-[#94A3B8]'
                              }`}
                            >
                              {promo.isActive
                                ? isAr
                                  ? 'نشط'
                                  : 'Active'
                                : isAr
                                  ? 'موقوف'
                                  : 'Paused'}
                            </button>
                          </div>
                        </div>

                        {/* Usage Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-[#94A3B8] tabular-nums">
                            <span>
                              {isAr ? 'الاستخدام:' : 'Usage:'}{' '}
                              <LtrNumber variant="mono" className="font-bold text-[#F8FAFC]">
                                {promo.usedCount} / {promo.maxUses}
                              </LtrNumber>
                            </span>
                            <span className="font-mono">
                              {isAr ? 'حتى' : 'Until'} {promo.expiresAt.slice(0, 10)}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#050914] overflow-hidden">
                            <div
                              className="h-full bg-[#38BDF8] transition-all"
                              style={{ width: `${usagePct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Custom Offers & Targeted Tenant Deals Section */}
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Gift className="h-4 w-4 text-[#5EEAD4]" />
                  <span>
                    {isAr
                      ? 'العروض المخصصة واستهداف المطاعم'
                      : 'Custom Offers & Tenant-Targeted Deals'}
                  </span>
                </h2>
                <p className="text-[11px] text-[#94A3B8]">
                  {isAr
                    ? 'أنشئ عروضاً مخصصة (سعر ثابت، خصم %، شهور مجانية، أو رصيد AI) وحدد المطاعم المستفيدة يدوياً.'
                    : 'Create tailored deals (fixed price, % discount, bonus months, or AI quota) and pick target restaurants manually.'}
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={openNewOfferModal}
                  className="btn-primary min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'عرض مخصص جديد' : 'New Custom Offer'}</span>
                </button>
              )}
            </div>

            {/* Inline Custom Offer Editor Panel */}
            {canEdit && offerModalOpen && (
              <div className="rounded-lg border border-[#38BDF8]/35 bg-[#050914] p-4 space-y-4 text-xs">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(255,255,255,0.08)]">
                  <h3 className="text-sm font-bold text-[#F8FAFC]">
                    {offerDraft.id
                      ? isAr
                        ? 'تعديل العرض المخصص'
                        : 'Edit Custom Offer'
                      : isAr
                        ? 'إنشاء عرض مخصص جديد'
                        : 'Create Custom Offer'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOfferModalOpen(false)}
                    className="btn-secondary h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer"
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Left: Offer Details (6 cols) */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'عنوان العرض (عربي)' : 'Offer Title (AR)'}
                        </span>
                        <input
                          type="text"
                          dir="rtl"
                          value={offerDraft.titleAr}
                          onChange={(e) => setOfferDraft({ ...offerDraft, titleAr: e.target.value })}
                          placeholder="عرض خاص للفروع المتعددة"
                          className={INPUT_CLS}
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'عنوان العرض (إنجليزي)' : 'Offer Title (EN)'}
                        </span>
                        <input
                          type="text"
                          dir="ltr"
                          value={offerDraft.titleEn}
                          onChange={(e) => setOfferDraft({ ...offerDraft, titleEn: e.target.value })}
                          placeholder="VIP Multi-Branch Deal"
                          className={INPUT_CLS}
                        />
                      </label>

                      <div className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8] block">
                          {isAr ? 'نوع العرض' : 'Offer Type'}
                        </span>
                        <Select
                          value={offerDraft.offerType}
                          onChange={(v) =>
                            setOfferDraft({ ...offerDraft, offerType: v as CustomOfferType })
                          }
                          options={[
                            {
                              value: 'percentage_discount',
                              label: isAr ? 'خصم بنسبة مئوية (%)' : 'Percentage Discount (%)',
                            },
                            {
                              value: 'fixed_price_override',
                              label: isAr ? 'سعر شهري ثابت (ج.م)' : 'Fixed Monthly Price (EGP)',
                            },
                            {
                              value: 'bonus_months',
                              label: isAr ? 'شهور إضافية مجانية' : 'Bonus Free Months',
                            },
                            {
                              value: 'extra_ai_quota',
                              label: isAr ? 'رصيد استيراد AI إضافي' : 'Extra AI Imports Quota',
                            },
                          ]}
                        />
                      </div>

                      <label className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'القيمة' : 'Offer Value'}
                        </span>
                        <input
                          type="number"
                          min={1}
                          value={offerDraft.value}
                          onChange={(e) =>
                            setOfferDraft({ ...offerDraft, value: Number(e.target.value) || 1 })
                          }
                          className={`${INPUT_CLS} num-mono tabular-nums`}
                        />
                      </label>

                      <div className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8] block">
                          {isAr ? 'الباقة المشمولة' : 'Target Plan'}
                        </span>
                        <Select
                          value={offerDraft.targetPlanId}
                          onChange={(v) =>
                            setOfferDraft({
                              ...offerDraft,
                              targetPlanId: v as CustomOfferItem['targetPlanId'],
                            })
                          }
                          options={[
                            { value: 'all', label: isAr ? 'كل الباقات' : 'All Plans' },
                            { value: 'starter', label: 'Starter' },
                            { value: 'pro_brand', label: 'Pro Brand' },
                          ]}
                        />
                      </div>

                      <label className="space-y-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          {isAr ? 'تاريخ الانتهاء' : 'Expiry Date'}
                        </span>
                        <input
                          type="date"
                          value={offerDraft.expiresAt}
                          onChange={(e) => setOfferDraft({ ...offerDraft, expiresAt: e.target.value })}
                          className={`${INPUT_CLS} num-mono tabular-nums`}
                        />
                      </label>
                    </div>

                    <label className="space-y-1 block">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'ملاحظات داخلية (اختياري)' : 'Internal Notes (optional)'}
                      </span>
                      <input
                        type="text"
                        value={offerDraft.notes ?? ''}
                        onChange={(e) => setOfferDraft({ ...offerDraft, notes: e.target.value })}
                        placeholder={isAr ? 'سبب العرض أو تفاصيل الاتفاق...' : 'Deal reason or notes...'}
                        className={INPUT_CLS}
                      />
                    </label>
                  </div>

                  {/* Right: Manual Tenant Selector (6 cols) */}
                  <div className="lg:col-span-6 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F8FAFC]">
                        {isAr ? 'تحديد المطاعم المستفيدة' : 'Target Restaurants'}
                      </span>
                      <SegmentedControl<'selected_tenants' | 'all_tenants'>
                        selectedValue={offerDraft.targetScope}
                        onChange={(v) => setOfferDraft({ ...offerDraft, targetScope: v })}
                        options={[
                          {
                            value: 'selected_tenants',
                            label: isAr ? 'اختيار يدوي' : 'Specific Tenants',
                          },
                          {
                            value: 'all_tenants',
                            label: isAr ? 'جميع المطاعم' : 'All Tenants',
                          },
                        ]}
                      />
                    </div>

                    {offerDraft.targetScope === 'selected_tenants' ? (
                      <div className="space-y-2 rounded-lg border border-[rgba(255,255,255,0.09)] bg-[#070D1D] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="relative flex-1 min-w-[180px]">
                            <Search className="h-3.5 w-3.5 text-[#64748B] absolute top-1/2 -translate-y-1/2 inset-s-3 pointer-events-none" />
                            <input
                              type="text"
                              value={tenantPickerSearch}
                              onChange={(e) => setTenantPickerSearch(e.target.value)}
                              placeholder={
                                isAr
                                  ? 'ابحث عن مطعم بالاسم، المدينة، أو الموبايل...'
                                  : 'Search restaurant by name, city, or phone...'
                              }
                              className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-8 pe-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                            />
                          </div>
                          <span className="text-[11px] font-bold text-[#7DD3FC] tabular-nums">
                            {offerDraft.targetTenantIds.length} {isAr ? 'محدد' : 'selected'}
                          </span>
                        </div>

                        <div className="max-h-52 overflow-y-auto divide-y divide-[rgba(255,255,255,0.06)] pe-1">
                          {filteredPickerTenants.map((t) => {
                            const checked = offerDraft.targetTenantIds.includes(t.tenantId);
                            return (
                              <label
                                key={t.tenantId}
                                className={`flex items-center justify-between gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors ${
                                  checked
                                    ? 'bg-[#38BDF8]/10'
                                    : 'hover:bg-[rgba(255,255,255,0.03)]'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                      const nextIds = checked
                                        ? offerDraft.targetTenantIds.filter((id) => id !== t.tenantId)
                                        : [...offerDraft.targetTenantIds, t.tenantId];
                                      setOfferDraft({ ...offerDraft, targetTenantIds: nextIds });
                                    }}
                                    className="rounded border-border accent-[#38BDF8]"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#F8FAFC] truncate">
                                      {t.businessName}
                                    </p>
                                    <p className="text-[10px] text-[#94A3B8] truncate">
                                      {t.city} · {t.ownerPhone}
                                    </p>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.06)] text-[10px] font-mono text-[#CBD5E1] shrink-0">
                                  {t.planId} · {t.status}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#070D1D] p-4 text-xs text-[#94A3B8]">
                        {isAr
                          ? 'سيتم تطبيق هذا العرض تلقائياً على جميع المطاعم المطابقة للباقة المحددة.'
                          : 'This offer will apply to all restaurants matching the selected plan.'}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[rgba(255,255,255,0.08)]">
                  <button
                    type="button"
                    onClick={() => setOfferModalOpen(false)}
                    className="btn-secondary px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={!offerDraft.titleEn.trim() && !offerDraft.titleAr.trim()}
                    onClick={async () => {
                      const finalTitleEn = offerDraft.titleEn.trim() || offerDraft.titleAr.trim();
                      const finalTitleAr = offerDraft.titleAr.trim() || offerDraft.titleEn.trim();
                      await dispatch(
                        upsertCustomOfferThunk({
                          ...offerDraft,
                          id: offerDraft.id || `offer-${Date.now()}`,
                          titleEn: finalTitleEn,
                          titleAr: finalTitleAr,
                          expiresAt: new Date(offerDraft.expiresAt).toISOString(),
                        })
                      );
                      setOfferModalOpen(false);
                      showToast(
                        offerDraft.id
                          ? isAr
                            ? 'تم تحديث العرض المخصص'
                            : 'Custom offer updated'
                          : isAr
                            ? 'تم إنشاء العرض المخصص'
                            : 'Custom offer created',
                        'success'
                      );
                    }}
                    className="btn-primary px-3.5 py-1.5 rounded-lg text-xs font-bold disabled:opacity-45 cursor-pointer"
                  >
                    {isAr ? 'حفظ العرض المخصص' : 'Save Custom Offer'}
                  </button>
                </div>
              </div>
            )}

            {customOffers.length === 0 ? (
              <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#050914]/60 p-8 text-center text-xs text-[#94A3B8]">
                {isAr ? 'لا توجد عروض مخصصة حالياً.' : 'No custom offers yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {customOffers.map((offer) => {
                  const targetedTenants = tenants.filter((t) =>
                    offer.targetTenantIds.includes(t.tenantId)
                  );
                  const isExpired = new Date(offer.expiresAt).getTime() < nowMs;
                  return (
                    <div
                      key={offer.id}
                      className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#050914]/70 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-[#14B8A6]/15 text-[#5EEAD4] text-[10px] font-semibold">
                              {formatOfferBadge(offer)}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.06)] text-[#CBD5E1] text-[10px] font-semibold">
                              {offer.targetPlanId === 'all'
                                ? isAr
                                  ? 'كل الباقات'
                                  : 'All Plans'
                                : offer.targetPlanId}
                            </span>
                            {isExpired && (
                              <span className="px-2 py-0.5 rounded-full bg-[#F43F5E]/15 text-[#FDA4AF] text-[10px] font-semibold">
                                {isAr ? 'منتهي' : 'Expired'}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-[#F8FAFC] mt-1.5">
                            {isAr ? offer.titleAr : offer.titleEn}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditOfferModal(offer)}
                                className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>{isAr ? 'تعديل' : 'Edit'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await dispatch(deleteCustomOfferThunk(offer.id));
                                  showToast(
                                    isAr ? 'تم حذف العرض المخصص' : 'Custom offer deleted',
                                    'info'
                                  );
                                }}
                                className="btn-danger rounded-lg p-1.5 cursor-pointer"
                                aria-label={isAr ? 'حذف' : 'Delete'}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {offer.notes && <p className="text-[11px] text-[#94A3B8]">{offer.notes}</p>}

                      {/* Targeted Tenants Display */}
                      <div className="space-y-1.5 pt-2 border-t border-[rgba(255,255,255,0.06)]">
                        <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Store className="h-3 w-3 text-[#38BDF8]" />
                            {offer.targetScope === 'all_tenants'
                              ? isAr
                                ? 'يشمل جميع المطاعم'
                                : 'Applies to all tenants'
                              : isAr
                                ? `المطاعم المستهدفة (${targetedTenants.length}):`
                                : `Targeted Tenants (${targetedTenants.length}):`}
                          </span>
                          <span className="font-mono tabular-nums">
                            {isAr ? 'حتى' : 'Until'} {offer.expiresAt.slice(0, 10)}
                          </span>
                        </div>

                        {offer.targetScope === 'selected_tenants' && (
                          <div className="flex flex-wrap gap-1.5">
                            {targetedTenants.length === 0 ? (
                              <span className="text-[11px] text-[#64748B]">
                                {isAr ? 'لم يتم تحديد مطاعم بعد' : 'No tenants selected yet'}
                              </span>
                            ) : (
                              targetedTenants.map((t) => (
                                <Link
                                  key={t.tenantId}
                                  to={`/tenants/${t.tenantId}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#7DD3FC] hover:bg-[#38BDF8]/20 transition-colors"
                                >
                                  <span>{t.businessName}</span>
                                  <span className="text-[10px] text-[#94A3B8]">({t.planId})</span>
                                  <ExternalLink className="h-2.5 w-2.5 opacity-75" />
                                </Link>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Pricing Matrix Rows */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-3.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={matrixSearch}
                onChange={(e) => setMatrixSearch(e.target.value)}
                placeholder={isAr ? 'بحث في بنود المقارنة...' : 'Search matrix features...'}
                className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-8 pe-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
            </div>
            <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums shrink-0">
              {filteredMatrixRows.length} / {matrixRows.length}{' '}
              {isAr ? 'بند' : 'features'}
            </span>
          </div>

          {filteredMatrixRows.length === 0 ? (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-xs text-[#94A3B8]">
              {isAr ? 'لا توجد بنود مطابقة للبحث.' : 'No matrix features match your search.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredMatrixRows.map((row) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-3 transition-colors hover:border-[#38BDF8]/45 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <LtrNumber
                        variant="mono"
                        className="rounded-md border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-2 py-0.5 text-[11px] text-[#7DD3FC]"
                      >
                        {row.groupKey}
                      </LtrNumber>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={async () => {
                            await dispatch(deletePricingMatrixRowThunk(row.id));
                            showToast(isAr ? 'تم حذف الصف' : 'Matrix row deleted', 'info');
                          }}
                          className="btn-danger inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer"
                          aria-label={isAr ? 'حذف' : 'Delete'}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#F8FAFC]">{row.labelAr}</p>
                      <p className="text-xs text-[#94A3B8]">{row.labelEn}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[rgba(255,255,255,0.07)] text-center">
                    <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914]/70 px-2 py-1.5">
                      <span className="block text-[10px] text-[#94A3B8]">Free</span>
                      <span className="mt-0.5 block text-xs font-semibold text-[#CBD5E1] tabular-nums">
                        {formatCellLabel(row.free, isAr)}
                      </span>
                    </div>
                    <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914]/70 px-2 py-1.5">
                      <span className="block text-[10px] text-[#94A3B8]">Starter</span>
                      <span className="mt-0.5 block text-xs font-semibold text-[#7DD3FC] tabular-nums">
                        {formatCellLabel(row.starter, isAr)}
                      </span>
                    </div>
                    <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914]/70 px-2 py-1.5">
                      <span className="block text-[10px] text-[#94A3B8]">Pro Brand</span>
                      <span className="mt-0.5 block text-xs font-semibold text-[#F3D98B] tabular-nums">
                        {formatCellLabel(row.proBrand, isAr)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {canEdit && (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3">
              <div className="pb-2 border-b border-[rgba(255,255,255,0.08)]">
                <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-[#38BDF8]" />
                  <span>{isAr ? 'إضافة صف مقارنة جديد' : 'Add Comparison Row'}</span>
                </h3>
              </div>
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
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newRowEn}
                  onChange={(e) => setNewRowEn(e.target.value)}
                  placeholder={isAr ? 'عنوان البند بالإنجليزية' : 'English label'}
                  className={INPUT_CLS}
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
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={newRowCustomEn}
                    onChange={(e) => setNewRowCustomEn(e.target.value)}
                    placeholder={isAr ? 'النص المخصص بالإنجليزية' : 'Custom cell EN'}
                    className={INPUT_CLS}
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
                className="btn-primary min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer"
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
