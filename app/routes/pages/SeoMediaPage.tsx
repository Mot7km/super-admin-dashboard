import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Copy,
  Image,
  Plus,
  RefreshCw,
  Save,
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
import { DataTable, type DataTableColumn } from '../../../src/components/common/table';
import Tabs from '../../../src/components/ui/Tabs';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import { lintMediaAsset } from '../../../src/utils/brandComplianceLinter';
import type { MediaAssetItem, SeoOverrideItem } from '../../../src/types/superAdmin';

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

  const [tab, setTab] = useState<'seo' | 'redirects' | 'media'>('seo');
  const [seoDrafts, setSeoDrafts] = useState<Record<string, SeoOverrideItem>>({});

  // New Redirect State
  const [srcPath, setSrcPath] = useState('');
  const [dstPath, setDstPath] = useState('');
  const [redirectCode, setRedirectCode] = useState<'301' | '302'>('301');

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

  const redirectColumns: DataTableColumn<(typeof redirects)[number]>[] = [
    {
      id: 'source',
      header: 'Source Path',
      accessorKey: 'sourcePath',
      sortable: true,
      minWidth: '180px',
      cell: ({ row: r }) => (
        <LtrNumber variant="mono" className="text-[#CBD5E1]">
          {r.sourcePath}
        </LtrNumber>
      ),
    },
    {
      id: 'destination',
      header: 'Destination Path',
      accessorKey: 'destinationPath',
      sortable: true,
      cell: ({ row: r }) => (
        <LtrNumber variant="mono" className="text-[#7DD3FC]">
          {r.destinationPath}
        </LtrNumber>
      ),
    },
    {
      id: 'code',
      header: 'Code',
      align: 'center',
      accessorKey: 'statusCode',
      sortable: true,
      cell: ({ row: r }) => (
        <span className="px-2 py-0.5 rounded bg-[#FBBF24]/14 border border-[#FBBF24]/30 text-[#FBBF24] font-bold">
          <LtrNumber variant="mono">{r.statusCode}</LtrNumber>
        </span>
      ),
    },
    ...(canEdit
      ? [
          {
            id: 'action',
            header: 'Action',
            align: 'end' as const,
            cell: ({ row: r }: { row: (typeof redirects)[number] }) => (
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
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'الـ SEO، التحويلات (301/302)، ومكتبة الوسائط' : 'SEO Overrides, Redirects & Media Library'}
        subtitle={
          isAr
            ? 'إدارة عناوين وأوصاف الصفحات (site:seo)، تحويلات الروابط، وفحص مقاسات WebP و1200×630 OG'
            : 'Manage per-route SEO meta & JSON-LD, 301/302 URL redirects, and WebP / 1200x630 media library'
        }
        icon={SearchCode}
        iconVariant="primary"
      />

      <Tabs<'seo' | 'redirects' | 'media'>
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'seo', label: isAr ? 'تجاوزات SEO' : 'SEO Overrides', icon: SearchCode },
          { key: 'redirects', label: isAr ? 'التحويلات 301/302' : 'URL Redirects', icon: ArrowRightLeft },
          { key: 'media', label: isAr ? 'مكتبة الوسائط' : 'Media Library', icon: Image },
        ]}
      />

      {tab === 'seo' && (
        <div className="space-y-4 text-xs">
          {effectiveSeo.map((seo) => (
            <div key={seo.id} className="surface-card rounded-[20px] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <LtrNumber variant="mono" className="font-bold text-sm text-[#7DD3FC]">
                  {seo.routePath}
                </LtrNumber>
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-semibold text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-semibold text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  disabled={!canEdit}
                  value={seo.descriptionAr}
                  onChange={(e) =>
                    setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, descriptionAr: e.target.value } }))
                  }
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
                />
                <textarea
                  rows={2}
                  dir="ltr"
                  disabled={!canEdit}
                  value={seo.descriptionEn}
                  onChange={(e) =>
                    setSeoDrafts((p) => ({ ...p, [seo.id]: { ...seo, descriptionEn: e.target.value } }))
                  }
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(saveSeoOverrideThunk(seo));
                    showToast(
                      isAr ? `تم حفظ SEO لـ ${seo.routePath} وتحديث site:seo` : `Saved & revalidated ${seo.routePath}`,
                      'success'
                    );
                  }}
                  className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{isAr ? 'حفظ وتحديث site:seo' : 'Save & Revalidate site:seo'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'redirects' && (
        <div className="space-y-4 text-xs">
          {canEdit && (
            <div className="surface-card rounded-[20px] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                dir="ltr"
                value={srcPath}
                onChange={(e) => setSrcPath(e.target.value)}
                placeholder="/old-path"
                className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
              <input
                type="text"
                dir="ltr"
                value={dstPath}
                onChange={(e) => setDstPath(e.target.value)}
                placeholder="/new-path"
                className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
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
                className="btn-primary min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة تحويل' : 'Add Redirect'}</span>
              </button>
            </div>
          )}

          <DataTable
            data={redirects}
            columns={redirectColumns}
            keyExtractor={(r) => r.id}
            enableSelection
            stickyFirstColumn
            maxHeight="52dvh"
            mobileCards
            search={{
              placeholder: isAr ? 'بحث بالمسار...' : 'Search source or destination...',
            }}
            pagination={{ pageSize: 10, pageSizeOptions: [10, 25, 50] }}
          />
        </div>
      )}

      {tab === 'media' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          {canEdit && (
            <div className="lg:col-span-5 surface-card rounded-[20px] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'تسجيل ملف وسائط جديد' : 'Register Media Asset'}
              </h2>
              <input
                type="text"
                dir="ltr"
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder="hero-banner.webp"
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
              <input
                type="text"
                dir="ltr"
                value={assetUrl}
                onChange={(e) => setAssetUrl(e.target.value)}
                placeholder="https://cdn.mot7km.store/..."
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="number"
                  value={assetHeight}
                  onChange={(e) => setAssetHeight(Number(e.target.value))}
                  placeholder="Height"
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="number"
                  value={assetSizeKb}
                  onChange={(e) => setAssetSizeKb(Number(e.target.value))}
                  placeholder="KB"
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="glass-obsidian-recessed p-3 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#F8FAFC]">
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
                className="btn-primary min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 font-bold cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة إلى المكتبة' : 'Add Media Asset'}</span>
              </button>
            </div>
          )}

          <div className="lg:col-span-7 space-y-2.5">
            {mediaAssets.map((m) => (
              <div
                key={m.id}
                className="surface-card rounded-[20px] p-4 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-[#F8FAFC]">{m.filename}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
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
                  className="btn-secondary min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  <span>{isAr ? 'نسخ URL' : 'Copy URL'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SeoMediaPage;
