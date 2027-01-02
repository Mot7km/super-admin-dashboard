import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  LayoutTemplate,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Star,
  Store,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchDemoTemplatesThunk,
  saveDemoTemplateThunk,
  saveSimulatorPresetsThunk,
  triggerWebsiteRevalidateThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import { lintDemoTemplate } from '../../../src/utils/brandComplianceLinter';
import type { DemoSimulatorPresets, DemoTemplate } from '../../../src/types/superAdmin';

const INPUT_CLASS =
  'w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8] transition-colors';

function hexToRgbString(hex: string): string {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return '22, 131, 199';
  const r = Number.parseInt(cleaned.slice(0, 2), 16);
  const g = Number.parseInt(cleaned.slice(2, 4), 16);
  const b = Number.parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return '22, 131, 199';
  return `${r}, ${g}, ${b}`;
}

const DemoTemplatesPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_website_cms');
  const dispatch = useAppDispatch();

  const templates = useAppSelector((state) => state.superAdmin.demoTemplates);
  const storedPresets = useAppSelector((state) => state.superAdmin.simulatorPresets);

  const [searchParams] = useSearchParams();
  const tab: 'templates' | 'simulator' =
    searchParams.get('tab') === 'simulator' ? 'simulator' : 'templates';
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DemoTemplate | null>(null);
  const [presetsDraft, setPresetsDraft] = useState<DemoSimulatorPresets | null>(null);

  useEffect(() => {
    void dispatch(fetchDemoTemplatesThunk());
  }, [dispatch]);

  const activeTemplate =
    draft ?? templates.find((t) => t.id === selectedId) ?? templates[0] ?? null;
  const presets = presetsDraft ?? storedPresets;

  const featuredCount = useMemo(() => {
    return templates.filter((t) => {
      if (activeTemplate && t.id === activeTemplate.id) return activeTemplate.isFeaturedOnHome;
      return t.isFeaturedOnHome;
    }).length;
  }, [templates, activeTemplate]);

  const issues = useMemo(() => {
    if (!activeTemplate) return [];
    return lintDemoTemplate(activeTemplate, featuredCount);
  }, [activeTemplate, featuredCount]);

  const handleNewTemplate = () => {
    const fresh: DemoTemplate = {
      id: `tpl-${Date.now()}`,
      slug: `template-${templates.length + 1}`,
      nameAr: 'قالب جديد',
      nameEn: 'New Menu Template',
      sampleBrandAr: 'علامة تجريبية',
      sampleBrandEn: 'Sample Venue',
      layoutAr: 'Grid Layout',
      layoutEn: 'Grid Layout',
      descAr: 'وصف القالب بالعربية للمنيو الرقمي.',
      descEn: 'English showcase description for the live menu template.',
      imageUrl: '/templates/custom-preview.webp',
      liveUrl: 'https://menu.mot7km.store/demo',
      accentHex: '#1683C7',
      accentRgb: '22, 131, 199',
      isFeaturedOnHome: false,
      sortOrder: templates.length + 1,
      isActive: true,
    };
    setSelectedId(fresh.id);
    setDraft(fresh);
  };

  const handleSaveTemplate = async (revalidate: boolean) => {
    if (!activeTemplate) return;
    const res = await dispatch(
      saveDemoTemplateThunk({ template: activeTemplate, revalidate })
    );
    if (saveDemoTemplateThunk.fulfilled.match(res)) {
      setSelectedId(res.payload.saved.id);
      setDraft(null);
      showToast(
        revalidate
          ? isAr
            ? 'تم حفظ القالب وتحديث site:templates'
            : 'Template saved & site:templates revalidated'
          : isAr
            ? 'تم حفظ القالب'
            : 'Template saved',
        'success'
      );
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'قوالب المنيو في الموقع' : 'Menu Templates'}
        subtitle={
          isAr
            ? 'تحكم في الـ 4 قوالب المعروضة كأمثلة في mot7km.store، وألوان وأصناف أداة تجربة المنيو.'
            : 'Manage the 4 example menus shown on mot7km.store and the presets in the live preview widget.'
        }
        icon={LayoutTemplate}
        iconVariant="primary"
        badges={[
          {
            text: `${featuredCount}/4 Home Featured`,
            variant: featuredCount === 4 ? 'success' : 'warning',
          },
        ]}
      >
        <div className="flex flex-wrap gap-2">
          {canEdit && tab === 'templates' && (
            <button
              type="button"
              onClick={handleNewTemplate}
              className="btn-secondary min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isAr ? 'قالب جديد' : 'Add Template'}</span>
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={async () => {
                await dispatch(
                  triggerWebsiteRevalidateThunk({
                    tags: ['site:templates'],
                    paths: ['/', '/demo'],
                  })
                );
                showToast(
                  isAr ? 'تم تحديث كاش القوالب site:templates' : 'Revalidated site:templates',
                  'success'
                );
              }}
              className="btn-primary min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isAr ? 'نشر وتحديث site:templates' : 'Publish site:templates'}</span>
            </button>
          )}
        </div>
      </PageHeader>

      {tab === 'templates' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Template List */}
          <div className="lg:col-span-4 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-3.5">
            <div className="flex items-center justify-between pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
              <span className="text-xs font-bold text-[#F8FAFC]">
                {isAr ? 'القوالب المتاحة' : 'Templates'}
              </span>
              <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                {templates.length}
              </span>
            </div>
            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {templates.map((t) => {
                const isSelected = activeTemplate?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(t.id);
                      setDraft(structuredClone(t));
                    }}
                    className={`w-full text-start py-2.5 px-2.5 rounded-lg transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#38BDF8]/10 text-[#F8FAFC]'
                        : 'hover:bg-[rgba(255,255,255,0.04)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0 border border-[rgba(255,255,255,0.2)]"
                          style={{ backgroundColor: t.accentHex }}
                        />
                        <span className="text-xs font-semibold text-[#F8FAFC] truncate">
                          {isAr ? t.nameAr : t.nameEn}
                        </span>
                      </div>
                      {t.isFeaturedOnHome && (
                        <Star className="h-3.5 w-3.5 text-[#F3D98B] fill-[#F3D98B] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5 truncate">
                      <LtrNumber variant="mono">{t.slug}</LtrNumber> · {t.layoutEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Template Editor */}
          <div className="lg:col-span-8 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4 text-xs">
            {!activeTemplate ? (
              <p className="text-center text-[#94A3B8] py-8">Select a template</p>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3 w-3 rounded-full shrink-0 border border-[rgba(255,255,255,0.2)]"
                      style={{ backgroundColor: activeTemplate.accentHex }}
                    />
                    <h2 className="text-sm font-bold text-[#F8FAFC] truncate">
                      {isAr ? activeTemplate.nameAr : activeTemplate.nameEn}
                    </h2>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                      activeTemplate.isFeaturedOnHome
                        ? 'bg-[#F3D98B]/15 text-[#F3D98B]'
                        : 'bg-[rgba(255,255,255,0.06)] text-[#94A3B8]'
                    }`}
                  >
                    {activeTemplate.isFeaturedOnHome
                      ? isAr
                        ? 'مميز بالرئيسية'
                        : 'Featured'
                      : isAr
                        ? 'غير مميز'
                        : 'Standard'}
                  </span>
                </div>

                <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#050914]/80 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
                    {issues.length === 0 ? (
                      <CheckCircle2 className="h-4 w-4 text-[#5EEAD4]" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />
                    )}
                    <span>{isAr ? 'فحص القالب (4 للرئيسية + WebP)' : 'Template Guardrail Check'}</span>
                  </div>
                  {issues.map((iss, idx) => (
                    <p key={idx} className="text-[11px] text-[#FBBF24]">
                      • {isAr ? iss.messageAr : iss.messageEn}
                    </p>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">Slug</span>
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={activeTemplate.slug}
                      onChange={(e) => setDraft({ ...activeTemplate, slug: e.target.value })}
                      className={`${INPUT_CLASS} num-mono`}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? 'لون الهوية (يولّد RGB تلقائياً)' : 'Accent Color -> RGB'}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        disabled={!canEdit}
                        value={activeTemplate.accentHex}
                        onChange={(e) =>
                          setDraft({
                            ...activeTemplate,
                            accentHex: e.target.value,
                            accentRgb: hexToRgbString(e.target.value),
                          })
                        }
                        className="h-8 w-11 rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] cursor-pointer"
                      />
                      <LtrNumber variant="mono" className="text-[11px] text-[#94A3B8] tabular-nums">
                        rgb({activeTemplate.accentRgb})
                      </LtrNumber>
                    </div>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">Name (AR)</span>
                    <input
                      type="text"
                      dir="rtl"
                      disabled={!canEdit}
                      value={activeTemplate.nameAr}
                      onChange={(e) => setDraft({ ...activeTemplate, nameAr: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">Name (EN)</span>
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={activeTemplate.nameEn}
                      onChange={(e) => setDraft({ ...activeTemplate, nameEn: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">Sample Brand (AR)</span>
                    <input
                      type="text"
                      dir="rtl"
                      disabled={!canEdit}
                      value={activeTemplate.sampleBrandAr}
                      onChange={(e) =>
                        setDraft({ ...activeTemplate, sampleBrandAr: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">Sample Brand (EN)</span>
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={activeTemplate.sampleBrandEn}
                      onChange={(e) =>
                        setDraft({ ...activeTemplate, sampleBrandEn: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">Live URL</span>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        dir="ltr"
                        disabled={!canEdit}
                        value={activeTemplate.liveUrl}
                        onChange={(e) => setDraft({ ...activeTemplate, liveUrl: e.target.value })}
                        className={`${INPUT_CLASS} flex-1 num-mono`}
                      />
                      <a
                        href={activeTemplate.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                        aria-label="Open live template"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">WebP Image URL</span>
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={activeTemplate.imageUrl}
                      onChange={(e) => setDraft({ ...activeTemplate, imageUrl: e.target.value })}
                      className={`${INPUT_CLASS} num-mono`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <textarea
                    rows={2}
                    dir="rtl"
                    disabled={!canEdit}
                    value={activeTemplate.descAr}
                    onChange={(e) => setDraft({ ...activeTemplate, descAr: e.target.value })}
                    className={INPUT_CLASS}
                  />
                  <textarea
                    rows={2}
                    dir="ltr"
                    disabled={!canEdit}
                    value={activeTemplate.descEn}
                    onChange={(e) => setDraft({ ...activeTemplate, descEn: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[rgba(255,255,255,0.08)]">
                  <div className="flex flex-wrap items-center gap-4 text-[#CBD5E1]">
                    <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={activeTemplate.isFeaturedOnHome}
                        onChange={(e) =>
                          setDraft({ ...activeTemplate, isFeaturedOnHome: e.target.checked })
                        }
                        className="accent-[#188AC2]"
                      />
                      <span>{isAr ? 'مميز في الصفحة الرئيسية (4 فقط)' : 'Featured on Home (4 max)'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={activeTemplate.isActive}
                        onChange={(e) => setDraft({ ...activeTemplate, isActive: e.target.checked })}
                        className="accent-[#188AC2]"
                      />
                      <span>{isAr ? 'نشط' : 'Active'}</span>
                    </label>
                  </div>

                  {canEdit && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSaveTemplate(false)}
                        className="btn-secondary min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{isAr ? 'حفظ' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveTemplate(true)}
                        className="btn-primary min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-semibold cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>{isAr ? 'حفظ وتحديث' : 'Save & Revalidate'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'simulator' && presets && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start text-xs">
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
              <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                <Palette className="h-4 w-4 text-[#38BDF8]" />
                <span>{isAr ? 'لوحات ألوان المحاكي (BRAND_COLORS)' : 'Simulator Brand Colors'}</span>
              </h2>
              <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                {presets.brandColors.length}
              </span>
            </div>
            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {presets.brandColors.map((col, idx) => (
                <div key={col.id} className="flex items-center gap-3 py-2.5">
                  <input
                    type="color"
                    disabled={!canEdit}
                    value={col.hex}
                    onChange={(e) => {
                      const next = presets.brandColors.map((c, i) =>
                        i === idx
                          ? { ...c, hex: e.target.value, rgb: hexToRgbString(e.target.value) }
                          : c
                      );
                      setPresetsDraft({ ...presets, brandColors: next });
                    }}
                    className="h-8 w-10 rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={col.name}
                    onChange={(e) => {
                      const next = presets.brandColors.map((c, i) =>
                        i === idx ? { ...c, name: e.target.value } : c
                      );
                      setPresetsDraft({ ...presets, brandColors: next });
                    }}
                    className={`${INPUT_CLASS} flex-1 font-semibold`}
                  />
                  <LtrNumber variant="mono" className="text-[11px] text-[#94A3B8] tabular-nums shrink-0">
                    rgb({col.rgb})
                  </LtrNumber>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
              <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                <Store className="h-4 w-4 text-[#5EEAD4]" />
                <span>
                  {isAr ? 'أنواع الأنشطة وصور Owner View' : 'Venue Types & Owner View Assets'}
                </span>
              </h2>
              <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                {presets.venueTypes.length}
              </span>
            </div>
            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {presets.venueTypes.map((vt, idx) => (
                <div key={vt.id} className="py-2.5 first:pt-0">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      dir="rtl"
                      disabled={!canEdit}
                      value={vt.nameAr}
                      onChange={(e) => {
                        const next = presets.venueTypes.map((v, i) =>
                          i === idx ? { ...v, nameAr: e.target.value } : v
                        );
                        setPresetsDraft({ ...presets, venueTypes: next });
                      }}
                      className={`${INPUT_CLASS} font-semibold`}
                    />
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={vt.nameEn}
                      onChange={(e) => {
                        const next = presets.venueTypes.map((v, i) =>
                          i === idx ? { ...v, nameEn: e.target.value } : v
                        );
                        setPresetsDraft({ ...presets, venueTypes: next });
                      }}
                      className={`${INPUT_CLASS} font-semibold`}
                    />
                  </div>
                </div>
              ))}
            </div>

            <label className="space-y-1 block pt-1">
              <span className="text-[11px] font-medium text-[#94A3B8]">
                Owner View WebP Assets (1 per line)
              </span>
              <textarea
                rows={2}
                dir="ltr"
                disabled={!canEdit}
                value={presets.ownerViewAssets.join('\n')}
                onChange={(e) =>
                  setPresetsDraft({
                    ...presets,
                    ownerViewAssets: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className={`${INPUT_CLASS} num-mono text-[11px]`}
              />
            </label>

            {canEdit && (
              <div className="pt-2 border-t border-[rgba(255,255,255,0.08)]">
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(saveSimulatorPresetsThunk(presets));
                    setPresetsDraft(null);
                    showToast(
                      isAr ? 'تم حفظ إعدادات المحاكي المباشر' : 'Simulator presets saved',
                      'success'
                    );
                  }}
                  className="btn-primary min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-semibold cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isAr ? 'حفظ إعدادات المحاكي' : 'Save Simulator Presets'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DemoTemplatesPage;
