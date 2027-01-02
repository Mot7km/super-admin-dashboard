import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Megaphone,
  MessageCircle,
  RefreshCw,
  Save,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchWebsiteSettingsThunk,
  saveWebsiteSettingsThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import { lintWebsiteSettings } from '../../../src/utils/brandComplianceLinter';
import type { WebsiteBrandSettings } from '../../../src/types/superAdmin';

const INPUT_CLASS =
  'w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8] transition-colors';

const WebsiteSettingsPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_website_cms');
  const dispatch = useAppDispatch();

  const stored = useAppSelector((state) => state.superAdmin.websiteSettings);
  const lastRevalidation = useAppSelector((state) => state.superAdmin.lastRevalidation);
  const [draft, setDraft] = useState<WebsiteBrandSettings | null>(null);

  useEffect(() => {
    void dispatch(fetchWebsiteSettingsThunk());
  }, [dispatch]);

  const form = draft ?? stored;

  const lintIssues = useMemo(() => {
    if (!form) return [];
    return lintWebsiteSettings(form);
  }, [form]);

  const hasBlockingErrors = lintIssues.some((i) => i.severity === 'error');

  if (!form) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 rounded-xl bg-[rgba(248,250,252,0.06)] border border-[rgba(255,255,255,0.08)]" />
        <div className="h-64 rounded-xl bg-[rgba(248,250,252,0.06)] border border-[rgba(255,255,255,0.08)]" />
      </div>
    );
  }

  const updateForm = (patch: Partial<WebsiteBrandSettings>) => {
    setDraft({ ...form, ...patch });
  };

  const handleSave = async (revalidate: boolean) => {
    if (revalidate && hasBlockingErrors) {
      showToast(
        isAr
          ? 'يوجد أخطاء امتثال/صيغة في الفاحص التلقائي — أصلحها قبل النشر الحي'
          : 'Fix Brand & Compliance Linter errors before publishing live',
        'error'
      );
      return;
    }
    const res = await dispatch(saveWebsiteSettingsThunk({ settings: form, revalidate }));
    if (saveWebsiteSettingsThunk.fulfilled.match(res)) {
      setDraft(null);
      showToast(
        revalidate
          ? isAr
            ? 'تم حفظ الإعدادات وتحديث كاش الموقع (site:brand) بنجاح'
            : 'Saved brand settings & revalidated site:brand'
          : isAr
            ? 'تم حفظ مسودة الإعدادات بنجاح'
            : 'Settings draft saved',
        'success'
      );
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'إعدادات الموقع العام والهوية (site_settings)' : 'Website Brand & Settings CMS'}
        subtitle={
          isAr
            ? 'نقطة تحكم موحدة لأرقام التواصل، إنستاباي، البريد الموحد mot7km.store، شريط الهيرو وقوالب الواتساب'
            : 'Centralized control for BRAND constants, InstaPay, unified emails, hero pill & WhatsApp templates'
        }
        icon={Globe}
        iconVariant="cyan"
        badges={[
          {
            text: `InstaPay: ${form.instaPayNumber}`,
            variant: 'primary',
            isLive: true,
          },
        ]}
      >
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleSave(false)}
              className="btn-secondary min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isAr ? 'حفظ محلي' : 'Save Draft'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave(true)}
              className="btn-primary min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {isAr ? 'نشر وتحديث الموقع الحي (site:brand)' : 'Publish & Revalidate site:brand'}
              </span>
            </button>
          </div>
        )}
      </PageHeader>

      {lastRevalidation && lastRevalidation.tags.includes('site:brand') && (
        <div className="rounded-xl border border-[#14B8A6]/30 bg-[#14B8A6]/10 px-4 py-2.5 text-xs text-[#5EEAD4] flex items-center justify-between gap-2">
          <span>
            {isAr
              ? `تم تحديث الكاش (${lastRevalidation.tags.join(', ')}) على ${lastRevalidation.targetUrl}`
              : `Cache revalidated (${lastRevalidation.tags.join(', ')}) at ${lastRevalidation.targetUrl}`}
          </span>
          <LtrNumber variant="mono" className="text-[11px] tabular-nums shrink-0">
            {new Date(lastRevalidation.timestamp).toLocaleTimeString()}
          </LtrNumber>
        </div>
      )}

      {/* Brand & Compliance Linter Box */}
      <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
        <div
          className={`flex items-center justify-between gap-2 ${
            lintIssues.length > 0 ? 'pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]' : ''
          }`}
        >
          <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
            {lintIssues.length === 0 ? (
              <CheckCircle2 className="h-4 w-4 text-[#5EEAD4]" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-[#FBBF24]" />
            )}
            <span>
              {isAr
                ? 'فاحص القواعد والامتثال التلقائي (Brand & Compliance Linter)'
                : 'Automated Brand & Compliance Linter'}
            </span>
          </h2>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
              lintIssues.length === 0
                ? 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                : hasBlockingErrors
                  ? 'bg-[#F43F5E]/15 text-[#FDA4AF]'
                  : 'bg-[#FBBF24]/15 text-[#FBBF24]'
            }`}
          >
            {lintIssues.length === 0
              ? isAr
                ? 'سليم 100%'
                : 'All checks passed'
              : `${lintIssues.length} ${isAr ? 'ملاحظات' : 'issues'}`}
          </span>
        </div>

        {lintIssues.length > 0 && (
          <div className="divide-y divide-[rgba(255,255,255,0.06)]">
            {lintIssues.map((issue, idx) => (
              <div
                key={`${issue.field}-${idx}`}
                className="py-2.5 flex items-center gap-2.5 text-xs"
              >
                <AlertTriangle
                  className={`h-3.5 w-3.5 shrink-0 ${
                    issue.severity === 'error' ? 'text-[#FDA4AF]' : 'text-[#FBBF24]'
                  }`}
                />
                <span
                  className={
                    issue.severity === 'error' ? 'text-[#FDA4AF] font-medium' : 'text-[#FBBF24]'
                  }
                >
                  {isAr ? issue.messageAr : issue.messageEn}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 1: Contact, InstaPay, Emails & Webhook */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3.5 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
            <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#38BDF8]" />
              <span>{isAr ? 'الهوية وقنوات التواصل والتفعيل' : 'Brand Contact & Activation Channels'}</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">WhatsApp (Intl 201...)</span>
              <input
                type="text"
                dir="ltr"
                disabled={!canEdit}
                value={form.whatsappNumber}
                onChange={(e) => updateForm({ whatsappNumber: e.target.value })}
                className={`${INPUT_CLASS} num-mono tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">WhatsApp Display</span>
              <input
                type="text"
                dir="ltr"
                disabled={!canEdit}
                value={form.whatsappDisplay}
                onChange={(e) => updateForm({ whatsappDisplay: e.target.value })}
                className={`${INPUT_CLASS} num-mono tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">InstaPay Number</span>
              <input
                type="text"
                dir="ltr"
                disabled={!canEdit}
                value={form.instaPayNumber}
                onChange={(e) => updateForm({ instaPayNumber: e.target.value })}
                className={`${INPUT_CLASS} num-mono tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">
                {isAr ? 'أيام التجربة المجانية' : 'Trial Days'}
              </span>
              <input
                type="number"
                min={1}
                max={60}
                disabled={!canEdit}
                value={form.trialDays}
                onChange={(e) => updateForm({ trialDays: Number(e.target.value) })}
                className={`${INPUT_CLASS} num-mono tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">
                {isAr ? 'نافذة التفعيل (AR)' : 'Activation Window (AR)'}
              </span>
              <input
                type="text"
                dir="rtl"
                disabled={!canEdit}
                value={form.activationWindowAr}
                onChange={(e) => updateForm({ activationWindowAr: e.target.value })}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">
                {isAr ? 'نافذة التفعيل (EN)' : 'Activation Window (EN)'}
              </span>
              <input
                type="text"
                dir="ltr"
                disabled={!canEdit}
                value={form.activationWindowEn}
                onChange={(e) => updateForm({ activationWindowEn: e.target.value })}
                className={INPUT_CLASS}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">Support Email</span>
              <input
                type="email"
                dir="ltr"
                disabled={!canEdit}
                value={form.supportEmail}
                onChange={(e) => updateForm({ supportEmail: e.target.value })}
                className={`${INPUT_CLASS} num-mono`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">Privacy Email</span>
              <input
                type="email"
                dir="ltr"
                disabled={!canEdit}
                value={form.privacyEmail}
                onChange={(e) => updateForm({ privacyEmail: e.target.value })}
                className={`${INPUT_CLASS} num-mono`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">Legal Email</span>
              <input
                type="email"
                dir="ltr"
                disabled={!canEdit}
                value={form.legalEmail}
                onChange={(e) => updateForm({ legalEmail: e.target.value })}
                className={`${INPUT_CLASS} num-mono`}
              />
            </label>
          </div>

          <label className="space-y-1 block pt-1">
            <span className="text-[11px] font-medium text-[#94A3B8]">
              {isAr ? 'رابط تحديث كاش الموقع (ISR Revalidate Webhook)' : 'ISR Revalidate Webhook URL'}
            </span>
            <input
              type="url"
              dir="ltr"
              disabled={!canEdit}
              value={form.revalidateWebhookUrl}
              onChange={(e) => updateForm({ revalidateWebhookUrl: e.target.value })}
              className={`${INPUT_CLASS} num-mono`}
            />
          </label>
        </div>

        {/* Section 2: Announcement Banner + Live Preview + Maintenance */}
        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3.5 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
            <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#38BDF8]" />
              <span>{isAr ? 'شريط الإعلان العلوي (FoundingPill)' : 'Hero Announcement Banner'}</span>
            </h2>
            <label className="inline-flex items-center gap-1.5 font-semibold text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={form.announcementBanner.enabled}
                onChange={(e) =>
                  updateForm({
                    announcementBanner: {
                      ...form.announcementBanner,
                      enabled: e.target.checked,
                    },
                  })
                }
                className="accent-[#188AC2]"
              />
              <span>{isAr ? 'مفعّل' : 'Enabled'}</span>
            </label>
          </div>

          {/* Live Hero Pill Preview */}
          {form.announcementBanner.enabled && (
            <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#050914]/80 p-3 space-y-2">
              <span className="text-[10px] eyebrow-latin font-bold text-[#94A3B8] block">
                {isAr ? 'معاينة فورية لشريط الهيرو' : 'Live Hero Pill Preview'}
              </span>
              <div
                className={`inline-block rounded-full ${
                  form.announcementBanner.badgeType === 'gold'
                    ? 'glass-bezel-gold'
                    : 'glass-bezel-sky'
                }`}
              >
                <div
                  className={`glass-obsidian inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    form.announcementBanner.badgeType === 'gold'
                      ? 'text-[#F3D98B]'
                      : 'text-[#7DD3FC]'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-current" />
                  <span>
                    {isAr ? form.announcementBanner.textAr : form.announcementBanner.textEn}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8] block">
                {isAr ? 'نوع الشارة' : 'Badge Variant'}
              </span>
              <Select
                disabled={!canEdit}
                value={form.announcementBanner.badgeType}
                onChange={(val) =>
                  updateForm({
                    announcementBanner: {
                      ...form.announcementBanner,
                      badgeType: val as 'gold' | 'sky',
                    },
                  })
                }
                options={[
                  { value: 'gold', label: 'Gold (Founding 30)' },
                  { value: 'sky', label: 'Sky (Product / Offer)' },
                ]}
              />
            </div>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">CTA Link (ctaHref)</span>
              <input
                type="text"
                dir="ltr"
                disabled={!canEdit}
                value={form.announcementBanner.ctaHref}
                onChange={(e) =>
                  updateForm({
                    announcementBanner: {
                      ...form.announcementBanner,
                      ctaHref: e.target.value,
                    },
                  })
                }
                className={`${INPUT_CLASS} num-mono`}
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium text-[#94A3B8]">
              {isAr ? 'نص الإعلان بالعربية' : 'Banner Text (AR)'}
            </span>
            <input
              type="text"
              dir="rtl"
              disabled={!canEdit}
              value={form.announcementBanner.textAr}
              onChange={(e) =>
                updateForm({
                  announcementBanner: { ...form.announcementBanner, textAr: e.target.value },
                })
              }
              className={INPUT_CLASS}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-[11px] font-medium text-[#94A3B8]">
              {isAr ? 'نص الإعلان بالإنجليزية' : 'Banner Text (EN)'}
            </span>
            <input
              type="text"
              dir="ltr"
              disabled={!canEdit}
              value={form.announcementBanner.textEn}
              onChange={(e) =>
                updateForm({
                  announcementBanner: { ...form.announcementBanner, textEn: e.target.value },
                })
              }
              className={INPUT_CLASS}
            />
          </label>

          {/* Maintenance Read-Only Notice */}
          <div className="pt-3 border-t border-[rgba(255,255,255,0.08)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#F8FAFC]">
                {isAr ? 'إشعار الصيانة (قراءة فقط)' : 'Read-Only Maintenance Banner'}
              </span>
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={form.maintenanceBanner.enabled}
                onChange={(e) =>
                  updateForm({
                    maintenanceBanner: {
                      ...form.maintenanceBanner,
                      enabled: e.target.checked,
                    },
                  })
                }
                className="accent-[#188AC2] cursor-pointer"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                dir="rtl"
                disabled={!canEdit}
                value={form.maintenanceBanner.messageAr}
                onChange={(e) =>
                  updateForm({
                    maintenanceBanner: {
                      ...form.maintenanceBanner,
                      messageAr: e.target.value,
                    },
                  })
                }
                placeholder="رسالة الصيانة بالعربية"
                className={INPUT_CLASS}
              />
              <input
                type="text"
                dir="ltr"
                disabled={!canEdit}
                value={form.maintenanceBanner.messageEn}
                onChange={(e) =>
                  updateForm({
                    maintenanceBanner: {
                      ...form.maintenanceBanner,
                      messageEn: e.target.value,
                    },
                  })
                }
                placeholder="Maintenance notice EN"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Social URLs & WhatsApp CTA Templates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start text-xs">
        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
            <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <Share2 className="h-4 w-4 text-[#7DD3FC]" />
              <span>{isAr ? 'روابط السوشيال ميديا' : 'Social Links'}</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['facebook', 'instagram', 'tiktok', 'linkedin'] as const).map((net) => (
              <label key={net} className="space-y-1">
                <span className="text-[11px] font-medium text-[#94A3B8] capitalize">{net}</span>
                <input
                  type="url"
                  dir="ltr"
                  disabled={!canEdit}
                  value={form.socials[net]}
                  onChange={(e) =>
                    updateForm({
                      socials: { ...form.socials, [net]: e.target.value },
                    })
                  }
                  className={`${INPUT_CLASS} num-mono`}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
            <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#5EEAD4]" />
              <span>
                {isAr ? 'قوالب رسائل الواتساب التلقائية' : 'Context WhatsApp Message Templates'}
              </span>
            </h2>
          </div>
          <div className="divide-y divide-[rgba(255,255,255,0.06)]">
            {(
              [
                ['heroTrial', 'Hero Trial CTA'],
                ['pricingPro', 'Pricing Pro CTA'],
                ['founding30', 'Founding 30 CTA'],
                ['demoPreview', 'Demo Preview CTA'],
                ['contactGeneral', 'Contact General CTA'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="py-2.5 first:pt-0 last:pb-0 space-y-1 block">
                <span className="text-[11px] font-medium text-[#94A3B8]">{label}</span>
                <input
                  type="text"
                  dir="rtl"
                  disabled={!canEdit}
                  value={form.whatsappTemplates[key]}
                  onChange={(e) =>
                    updateForm({
                      whatsappTemplates: {
                        ...form.whatsappTemplates,
                        [key]: e.target.value,
                      },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WebsiteSettingsPage;
