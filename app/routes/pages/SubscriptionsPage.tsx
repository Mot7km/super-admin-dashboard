import { useEffect, useState } from 'react';
import { Save, Tags } from 'lucide-react';
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchPlansAndConfigThunk,
  savePaymentConfigThunk,
  savePlanThunk,
  upsertPromoCodeThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/Toast';
import type {
  PaymentGatewayConfig,
  SubscriptionPlanConfig,
} from '../../../src/types/superAdmin';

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

  const [draftPlans, setDraftPlans] = useState<Record<string, SubscriptionPlanConfig>>({});
  const [draftGateway, setDraftGateway] = useState<PaymentGatewayConfig | null>(null);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState(30);

  useEffect(() => {
    void dispatch(fetchPlansAndConfigThunk());
  }, [dispatch]);

  const plans = storePlans.map((p) => draftPlans[p.planId] ?? p);
  const gateway = draftGateway ?? storeGateway;

  const handlePlanChange = (plan: SubscriptionPlanConfig, patch: Partial<SubscriptionPlanConfig>) => {
    setDraftPlans((prev) => ({
      ...prev,
      [plan.planId]: { ...plan, ...patch },
    }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'الباقات، العروض، وإعدادات InstaPay' : 'Plans, Promo Codes & InstaPay Config'}
        subtitle={
          isAr
            ? 'تعديل حدود Option A وأكواد الخصم ورقم التحويل ديناميكياً بدون إعادة نشر'
            : 'Configure Option A plan limits, promo codes, and manual InstaPay number'
        }
        icon={Tags}
        iconVariant="purple"
      />

      {/* 3 Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => (
          <div key={plan.planId} className="rounded-2xl border border-border bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-foreground">
                {isAr ? plan.nameAr : plan.nameEn}
              </h2>
              <span className="text-[11px] font-mono text-muted-foreground">{plan.planId}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] text-muted-foreground">{isAr ? 'شهري (ج.م)' : 'Monthly (EGP)'}</span>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={plan.monthlyPriceEgp}
                  onChange={(e) => handlePlanChange(plan, { monthlyPriceEgp: Number(e.target.value) })}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-muted-foreground">{isAr ? 'سنوي (ج.م)' : 'Annual (EGP)'}</span>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={plan.annualPriceEgp}
                  onChange={(e) => handlePlanChange(plan, { annualPriceEgp: Number(e.target.value) })}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-muted-foreground">{isAr ? 'حد الفروع' : 'Max Branches'}</span>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={plan.maxBranches}
                  onChange={(e) => handlePlanChange(plan, { maxBranches: Number(e.target.value) })}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-muted-foreground">{isAr ? 'استيراد AI/شهر' : 'AI Imports/mo'}</span>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={plan.aiImportsPerMonth}
                  onChange={(e) => handlePlanChange(plan, { aiImportsPerMonth: Number(e.target.value) })}
                  className="w-full rounded-xl border border-border bg-background px-2.5 py-1.5"
                />
              </label>
            </div>

            {canEdit && (
              <button
                type="button"
                onClick={async () => {
                  await dispatch(savePlanThunk(plan));
                  showToast(isAr ? `تم حفظ باقة ${plan.planId}` : `Saved ${plan.planId}`, 'success');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary text-primary-foreground py-2 text-xs font-bold cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isAr ? 'حفظ الباقة' : 'Save Plan'}</span>
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Payment Gateway Config & Promo Codes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {gateway && (
          <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
            <h2 className="text-sm font-bold">
              {isAr ? 'إعدادات الدفع اليدوي (InstaPay)' : 'Manual Payment Gateway Config'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] text-muted-foreground">InstaPay Number</span>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={gateway.instaPayNumber}
                  onChange={(e) => setDraftGateway({ ...gateway, instaPayNumber: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-muted-foreground">Support WhatsApp</span>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={gateway.supportWhatsapp}
                  onChange={(e) => setDraftGateway({ ...gateway, supportWhatsapp: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono"
                />
              </label>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={async () => {
                  await dispatch(savePaymentConfigThunk(gateway));
                  showToast(isAr ? 'تم تحديث إعدادات الدفع' : 'Payment config saved', 'success');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isAr ? 'حفظ الإعدادات' : 'Save Config'}</span>
              </button>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
          <h2 className="text-sm font-bold">{isAr ? 'أكواد الخصم والعروض' : 'Promo Codes'}</h2>
          {canEdit && (
            <div className="flex gap-2">
              <input
                type="text"
                value={newPromoCode}
                onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                placeholder="FOUNDING30"
                className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs font-mono"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={newPromoDiscount}
                onChange={(e) => setNewPromoDiscount(Number(e.target.value))}
                className="w-20 rounded-xl border border-border bg-background px-2.5 py-2 text-xs"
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
                className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                {isAr ? 'إضافة' : 'Add'}
              </button>
            </div>
          )}

          <div className="space-y-2">
            {promos.map((promo) => (
              <div
                key={promo.id}
                className="flex items-center justify-between p-2.5 rounded-xl border border-border text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-primary">{promo.code}</span> ·{' '}
                  <span className="font-bold">{promo.discountPercent}%</span>
                </div>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <span>
                    {promo.usedCount}/{promo.maxUses}
                  </span>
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
                    className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                      promo.isActive
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-surface-subtle text-muted-foreground'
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
    </div>
  );
};

export default SubscriptionsPage;
