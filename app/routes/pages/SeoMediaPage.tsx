import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Save,
  Search,
  SearchCode,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  addMediaAssetThunk,
  deleteUrlRedirectThunk,
  fetchSeoAndMediaThunk,
  saveSeoOverrideThunk,
  saveUrlRedirectThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import { lintMediaAsset } from '../../../src/utils/brandComplianceLinter';
import type { MediaAssetItem, SeoOverrideItem } from '../../../src/types/superAdmin';

const INPUT_CLASS =
  'w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8] transition-colors';

const SeoMediaPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_website_cms');
  const dispatch = useAppDispatch();

  const seoOverrides = useAppSelector((state) => state.superAdmin.seoOverrides);
  const redirects = useAppSelector((state) => state.superAdmin.urlRedirects);
  const mediaAssets = useAppSelector((state) => state.superAdmin.mediaAssets);

  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const tab: 'seo' | 'redirects' | 'media' =
    rawTab === 'redirects' || rawTab === 'media' ? rawTab : 'seo';
  const [seoDrafts, setSeoDrafts] = useState<Record<string, SeoOverrideItem>>({});

  // New Redirect State
  const [srcPath, setSrcPath] = useState('');
  const [dstPath, setDstPath] = useState('');
  const [redirectCode, setRedirectCode] = useState<'301' | '302'>('301');
  const [redirectSearch, setRedirectSearch] = useState('');

  // New Media Asset State
  const [assetName, setAssetName] = useState('');
  const [assetUrl, setAssetUrl] = useState('');
  const [assetMime, setAssetMime] = useState<MediaAssetItem['mimeType']>('image/webp');
  const [assetTag, setAssetTag] = useState<MediaAssetItem['usageTag']>('template');
  const [assetWidth, setAssetWidth] = useState(1200);
  const [assetHeight, setAssetHeight] = useState(630);
  const [assetSizeKb, setAssetSizeKb] = useState(160);

  useEffect(() => {
    void dispatch(fetchSeoAndMediaThunk());
  }, [dispatch]);

  const effectiveSeo = seoOverrides.map((s) => seoDrafts[s.id] ?? s);

  const candidateAsset: MediaAssetItem = useMemo(
    () => ({
      id: 'preview',
      filename: assetName || 'asset.webp',
      url: assetUrl || '/media/asset.webp',
      mimeType: assetMime,
      width: assetWidth,
      height: assetHeight,
      sizeKb: assetSizeKb,
      usageTag: assetTag,
      createdAt: new Date().toISOString(),
    }),
    [assetName, assetUrl, assetMime, assetWidth, assetHeight, assetSizeKb, assetTag]
  );

  const assetIssues = useMemo(() => lintMediaAsset(candidateAsset), [candidateAsset]);

  const filteredRedirects = useMemo(() => {
    const q = redirectSearch.trim().toLowerCase();
    if (!q) return redirects;
    return redirects.filter(
      (r) =>
        r.sourcePath.toLowerCase().includes(q) || r.destinationPath.toLowerCase().includes(q)
    );
  }, [redirects, redirectSearch]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'الـ SEO، التحويلات (301/302)، ومكتبة الوسائط' : 'SEO Overrides, Redirects & Media Library'}
        subtitle={
          isAr
            ? 'إدارة عناوين وأوصاف الصفحات (site:seo)، تحويلات الروابط، وفحص مقاسات WebP و1200×630 OG'
            : 'Manage per-route SEO meta & JSON-LD, 301/302 URL redirects, and WebP / 1200x630 media library'
        }
        icon={SearchCode}
        iconVariant="primary"
        badges={[
          {
            text:
              tab === 'seo'
                ? `${effectiveSeo.length} routes`
                : tab === 'redirects'
                  ? `${redirects.length} rules`
                  : `${mediaAssets.length} assets`,
            variant: 'cyan',
          },
        ]}
      />

      {tab === 'seo' && (
        <div className="space-y-4 text-xs">
          {effectiveSeo.map((seo) => (
            <div
              key={seo.id}
              className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <LtrNumber variant="mono" className="font-bold text-sm text-[#7DD3FC]">
                  {seo.routePath}
                </LtrNumber>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 font-semibold text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={seo.noindex}
                      onChange={(e) =>
                        setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, noindex: e.target.checked } }))
                      }
                      className="accent-[#188AC2]"
                    />
                    <span>noindex</span>
                  </label>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(saveSeoOverrideThunk(seo));
                        showToast(
                          isAr
                            ? `تم حفظ SEO لـ ${seo.routePath} وتحديث site:seo`
                            : `Saved & revalidated ${seo.routePath}`,
                          'success'
                        );
                      }}
                      className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isAr ? 'حفظ وتحديث site:seo' : 'Save & Revalidate'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  dir="rtl"
                  disabled={!canEdit}
                  value={seo.titleAr}
                  onChange={(e) =>
                    setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, titleAr: e.target.value } }))
                  }
                  placeholder="Title AR"
                  className={`${INPUT_CLASS} font-semibold`}
                />
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEdit}
                  value={seo.titleEn}
                  onChange={(e) =>
                    setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, titleEn: e.target.value } }))
                  }
                  placeholder="Title EN"
                  className={`${INPUT_CLASS} font-semibold`}
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  disabled={!canEdit}
                  value={seo.descriptionAr}
                  onChange={(e) =>
                    setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, descriptionAr: e.target.value } }))
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
                <textarea
                  rows={2}
                  dir="ltr"
                  disabled={!canEdit}
                  value={seo.descriptionEn}
                  onChange={(e) =>
                    setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, descriptionEn: e.target.value } }))
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEdit}
                  value={seo.ogImageUrl}
                  onChange={(e) =>
                    setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, ogImageUrl: e.target.value } }))
                  }
                  placeholder="/og/route-og.jpg"
                  className={`${INPUT_CLASS} num-mono`}
                />
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEdit}
                  value={seo.jsonLdExtra}
                  onChange={(e) =>
                    setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, jsonLdExtra: e.target.value } }))
                  }
                  placeholder="Optional JSON-LD snippet"
                  className={`${INPUT_CLASS} num-mono`}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'redirects' && (
        <div className="space-y-4 text-xs">
          {canEdit && (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
              <input
                type="text"
                dir="ltr"
                value={srcPath}
                onChange={(e) => setSrcPath(e.target.value)}
                placeholder="/old-path"
                className={`${INPUT_CLASS} num-mono`}
              />
              <input
                type="text"
                dir="ltr"
                value={dstPath}
                onChange={(e) => setDstPath(e.target.value)}
                placeholder="/new-path"
                className={`${INPUT_CLASS} num-mono`}
              />
              <Select
                value={redirectCode}
                onChange={(v) => setRedirectCode(v as '301' | '302')}
                options={[
                  { value: '301', label: '301 Permanent' },
                  { value: '302', label: '302 Temporary' },
                ]}
              />
              <button
                type="button"
                onClick={async () => {
                  if (!srcPath.startsWith('/') || !dstPath.startsWith('/')) {
                    showToast(isAr ? 'يجب أن يبدأ المسار بـ /' : 'Paths must start with /', 'error');
                    return;
                  }
                  await dispatch(
                    saveUrlRedirectThunk({
                      id: `red-${Date.now()}`,
                      sourcePath: srcPath.trim(),
                      destinationPath: dstPath.trim(),
                      statusCode: redirectCode === '301' ? 301 : 302,
                      isActive: true,
                      createdAt: new Date().toISOString(),
                    })
                  );
                  setSrcPath('');
                  setDstPath('');
                  showToast(isAr ? 'تمت إضافة التحويل' : 'Redirect saved', 'success');
                }}
                className="btn-primary inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة تحويل' : 'Add Redirect'}</span>
              </button>
            </div>
          )}

          <div className="relative max-w-md">
            <Search className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={redirectSearch}
              onChange={(e) => setRedirectSearch(e.target.value)}
              placeholder={isAr ? 'بحث بالمسار...' : 'Search source or destination...'}
              className={`${INPUT_CLASS} ps-8`}
            />
          </div>

          {filteredRedirects.length === 0 ? (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-xs text-[#94A3B8]">
              {isAr ? 'لا توجد تحويلات مطابقة' : 'No matching redirects'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredRedirects.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-full bg-[#FBBF24]/14 text-[#FBBF24] text-[11px] font-semibold tabular-nums shrink-0">
                      <LtrNumber variant="mono">{r.statusCode}</LtrNumber>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <LtrNumber variant="mono" className="text-[#CBD5E1] truncate">
                        {r.sourcePath}
                      </LtrNumber>
                      <ArrowRight className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
                      <LtrNumber variant="mono" className="text-[#7DD3FC] truncate">
                        {r.destinationPath}
                      </LtrNumber>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={async () => {
                        await dispatch(saveUrlRedirectThunk({ ...r, isActive: !r.isActive }));
                        showToast(
                          isAr
                            ? !r.isActive
                              ? 'تم تفعيل التحويل'
                              : 'تم تعطيل التحويل'
                            : !r.isActive
                              ? 'Redirect enabled'
                              : 'Redirect paused',
                          'success'
                        );
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                        r.isActive
                          ? 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                          : 'bg-[#64748B]/20 text-[#94A3B8]'
                      } ${canEdit ? 'cursor-pointer hover:opacity-85' : 'opacity-60 cursor-not-allowed'}`}
                    >
                      {r.isActive ? (isAr ? 'مفعّل' : 'Active') : isAr ? 'معطّل' : 'Inactive'}
                    </button>

                    {canEdit && (
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatch(deleteUrlRedirectThunk(r.id));
                          showToast(isAr ? 'تم حذف التحويل' : 'Redirect deleted', 'info');
                        }}
                        className="btn-danger rounded-lg p-1.5 cursor-pointer"
                        aria-label="Delete redirect"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'media' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-xs">
          {canEdit && (
            <div className="lg:col-span-5 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'تسجيل ملف وسائط جديد' : 'Register Media Asset'}
                </h2>
              </div>

              <input
                type="text"
                dir="ltr"
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder="hero-banner.webp"
                className={`${INPUT_CLASS} num-mono`}
              />
              <input
                type="text"
                dir="ltr"
                value={assetUrl}
                onChange={(e) => setAssetUrl(e.target.value)}
                placeholder="https://cdn.mot7km.store/..."
                className={`${INPUT_CLASS} num-mono`}
              />
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={assetTag}
                  onChange={(v) => setAssetTag(v as MediaAssetItem['usageTag'])}
                  options={[
                    { value: 'template', label: 'Template (WebP)' },
                    { value: 'og_image', label: 'OG Image (1200x630)' },
                    { value: 'blog_cover', label: 'Blog Cover (WebP)' },
                    { value: 'feature', label: 'Feature Asset' },
                    { value: 'general', label: 'General' },
                  ]}
                />
                <Select
                  value={assetMime}
                  onChange={(v) => setAssetMime(v as MediaAssetItem['mimeType'])}
                  options={[
                    { value: 'image/webp', label: 'image/webp' },
                    { value: 'image/jpeg', label: 'image/jpeg' },
                    { value: 'image/png', label: 'image/png' },
                  ]}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={assetWidth}
                  onChange={(e) => setAssetWidth(Number(e.target.value))}
                  placeholder="Width"
                  className={`${INPUT_CLASS} num-mono tabular-nums`}
                />
                <input
                  type="number"
                  value={assetHeight}
                  onChange={(e) => setAssetHeight(Number(e.target.value))}
                  placeholder="Height"
                  className={`${INPUT_CLASS} num-mono tabular-nums`}
                />
                <input
                  type="number"
                  value={assetSizeKb}
                  onChange={(e) => setAssetSizeKb(Number(e.target.value))}
                  placeholder="KB"
                  className={`${INPUT_CLASS} num-mono tabular-nums`}
                />
              </div>

              <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#0B1226]/70 p-3 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
                  {assetIssues.length === 0 ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#14B8A6]" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#FBBF24]" />
                  )}
                  <span>{isAr ? 'فحص الأبعاد والحجم والصيغة' : 'WebP / OG Dimension Guard'}</span>
                </div>
                {assetIssues.map((iss, idx) => (
                  <p key={idx} className="text-[11px] text-[#FBBF24]">
                    • {isAr ? iss.messageAr : iss.messageEn}
                  </p>
                ))}
              </div>

              <button
                type="button"
                onClick={async () => {
                  const blocking = assetIssues.find((i) => i.severity === 'error');
                  if (blocking) {
                    showToast(isAr ? blocking.messageAr : blocking.messageEn, 'error');
                    return;
                  }
                  await dispatch(
                    addMediaAssetThunk({
                      ...candidateAsset,
                      id: `med-${Date.now()}`,
                    })
                  );
                  setAssetName('');
                  setAssetUrl('');
                  showToast(isAr ? 'تمت إضافة الملف للمكتبة' : 'Media asset registered', 'success');
                }}
                className="btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة إلى المكتبة' : 'Add Media Asset'}</span>
              </button>
            </div>
          )}

          <div
            className={`${canEdit ? 'lg:col-span-7' : 'lg:col-span-12'} rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4`}
          >
            <div className="flex items-center justify-between pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-[#38BDF8]" />
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'ملفات الوسائط المسجلة' : 'Registered Media Assets'}
                </h2>
              </div>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">
                {mediaAssets.length} {isAr ? 'ملف' : 'files'}
              </span>
            </div>

            {mediaAssets.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-8 text-center">
                {isAr ? 'لا توجد ملفات وسائط' : 'No media assets registered'}
              </p>
            ) : (
              <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                {mediaAssets.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 px-2 -mx-2 rounded-lg hover:bg-[rgba(255,255,255,0.04)] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#F8FAFC] truncate">{m.filename}</p>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5 tabular-nums">
                        <LtrNumber variant="mono">
                          {m.usageTag} · {m.mimeType} · {m.width}×{m.height} · {m.sizeKb} KB
                        </LtrNumber>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(m.url);
                        showToast(isAr ? 'تم نسخ رابط الملف' : 'URL copied', 'info');
                      }}
                      className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <Copy className="h-3.5 w-3.5 text-[#7DD3FC]" />
                      <span>{isAr ? 'نسخ URL' : 'Copy URL'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SeoMediaPage;
