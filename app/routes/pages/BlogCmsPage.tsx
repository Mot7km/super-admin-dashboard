import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Eye,
  FileCode2,
  FileText,
  Plus,
  RefreshCw,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchBlogCmsThunk,
  upsertBlogArticleThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import { lintBlogArticle } from '../../../src/utils/brandComplianceLinter';
import type {
  BlogArticle,
  BlogArticleStatus,
  BlogCategory,
  BlogSection,
} from '../../../src/types/superAdmin';

function createEmptyArticle(): BlogArticle {
  return {
    id: `art-${Date.now()}`,
    slug: 'new-mot7km-guide',
    category: 'growth',
    status: 'draft',
    isFeatured: false,
    publishedAt: null,
    updatedAt: new Date().toISOString(),
    readMin: 4,
    coverWebpUrl: '/blog/new-guide.webp',
    ogImageUrl: '/blog/og-new-guide.jpg',
    ogWidth: 1200,
    ogHeight: 630,
    titleAr: '',
    titleEn: '',
    excerptAr: '',
    excerptEn: '',
    takeawaysAr: [''],
    takeawaysEn: [''],
    keywordsAr: ['منيو مطعمك'],
    keywordsEn: ['Mot7km QR Menu'],
    sections: [
      {
        id: `sec-${Date.now()}`,
        anchorId: 'overview',
        headingAr: '',
        headingEn: '',
        paragraphsAr: [''],
        paragraphsEn: [''],
        sortOrder: 1,
      },
    ],
    relatedSlugs: [],
  };
}

const BlogCmsPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_blog');
  const dispatch = useAppDispatch();

  const articles = useAppSelector((state) => state.superAdmin.blogArticles);
  const redirects = useAppSelector((state) => state.superAdmin.urlRedirects);
  const lastRevalidation = useAppSelector((state) => state.superAdmin.lastRevalidation);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BlogArticle | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | BlogArticleStatus>('all');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sitemapOpen, setSitemapOpen] = useState(false);

  useEffect(() => {
    void dispatch(fetchBlogCmsThunk());
  }, [dispatch]);

  const filteredArticles = useMemo(() => {
    if (statusFilter === 'all') return articles;
    return articles.filter((a) => a.status === statusFilter);
  }, [articles, statusFilter]);

  const activeArticle =
    draft ??
    filteredArticles.find((a) => a.id === selectedId) ??
    filteredArticles[0] ??
    null;

  const lintIssues = useMemo(() => {
    if (!activeArticle) return [];
    return lintBlogArticle(activeArticle);
  }, [activeArticle]);

  const hasBlockingErrors = lintIssues.some((i) => i.severity === 'error');

  const sitemapXml = useMemo(() => {
    const published = articles.filter((a) => a.status === 'published');
    const urls = published
      .map(
        (a) =>
          `  <url>\n    <loc>https://mot7km.store/blog/${a.slug}</loc>\n    <lastmod>${(a.updatedAt || '').slice(0, 10)}</lastmod>\n  </url>`
      )
      .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
  }, [articles]);

  const handleSelectArticle = (article: BlogArticle) => {
    setSelectedId(article.id);
    setDraft(structuredClone(article));
  };

  const handleCreateNew = () => {
    const fresh = createEmptyArticle();
    setSelectedId(fresh.id);
    setDraft(fresh);
  };

  const updateDraft = (patch: Partial<BlogArticle>) => {
    if (!activeArticle) return;
    setDraft({ ...activeArticle, ...patch });
  };

  const updateSection = (secId: string, patch: Partial<BlogSection>) => {
    if (!activeArticle) return;
    setDraft({
      ...activeArticle,
      sections: activeArticle.sections.map((s) => (s.id === secId ? { ...s, ...patch } : s)),
    });
  };

  const handleSave = async (publishAndRevalidate: boolean) => {
    if (!activeArticle) return;
    if (publishAndRevalidate && hasBlockingErrors) {
      showToast(
        isAr
          ? 'فاحص الـ SEO والقواعد رصد أخطاء تمنع النشر — راجع التنبيهات الحمراء'
          : 'Pre-publish SEO & Brand Linter found blocking errors',
        'error'
      );
      return;
    }

    const payloadArticle: BlogArticle = {
      ...activeArticle,
      status: publishAndRevalidate ? 'published' : activeArticle.status,
    };

    const res = await dispatch(
      upsertBlogArticleThunk({ article: payloadArticle, revalidate: publishAndRevalidate })
    );
    if (upsertBlogArticleThunk.fulfilled.match(res)) {
      setSelectedId(res.payload.article.id);
      setDraft(null);
      if (res.payload.redirectCreated) {
        showToast(
          isAr
            ? `تم الحفظ وإنشاء تحويل 301 تلقائي من ${res.payload.redirectCreated.sourcePath}`
            : `Saved & created auto-301 redirect from ${res.payload.redirectCreated.sourcePath}`,
          'info'
        );
      } else {
        showToast(
          publishAndRevalidate
            ? isAr
              ? 'تم نشر المقال وتحديث كاش المدونة وsitemap.xml'
              : 'Published article & revalidated site:blog + /sitemap.xml'
            : isAr
              ? 'تم حفظ مسودة المقال'
              : 'Article draft saved',
          'success'
        );
      }
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'مدير المدونة والـ SEO الديناميكي' : 'Dynamic Blog & SEO CMS'}
        subtitle={
          isAr
            ? 'تحرير مقالات ثنائية اللغة (AR | EN)، تحويلات 301 تلقائية عند تغيير الـ Slug، ومزامنة sitemap.xml'
            : 'Side-by-side AR/EN article editor, auto 301 redirects on slug change, and live sitemap sync'
        }
        icon={FileText}
        iconVariant="emerald"
        badges={[
          {
            text: `${articles.filter((a) => a.status === 'published').length} ${isAr ? 'منشور' : 'published'}`,
            variant: 'success',
          },
          {
            text: `${redirects.length} redirects`,
            variant: 'cyan',
          },
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSitemapOpen((v) => !v)}
            className="btn-secondary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            <span>{isAr ? 'معاينة sitemap & 301' : 'Sitemap & 301s'}</span>
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={handleCreateNew}
              className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isAr ? 'مقال جديد' : 'New Article'}</span>
            </button>
          )}
        </div>
      </PageHeader>

      {lastRevalidation && lastRevalidation.tags.includes('site:blog') && (
        <div className="rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10 px-4 py-2.5 text-xs text-[#5EEAD4] flex items-center justify-between gap-2">
          <span>
            {isAr
              ? `تم تحديث ${lastRevalidation.paths.join(' و ')} على الموقع الحي`
              : `Revalidated ${lastRevalidation.paths.join(', ')}`}
          </span>
          <LtrNumber variant="mono" className="text-[11px] shrink-0">
            {new Date(lastRevalidation.timestamp).toLocaleTimeString()}
          </LtrNumber>
        </div>
      )}

      {sitemapOpen && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 surface-card rounded-[20px] p-4 text-xs">
          <div className="space-y-2">
            <h3 className="font-bold text-[#F8FAFC] flex items-center gap-1.5">
              <FileCode2 className="h-4 w-4 text-[#38BDF8]" />
              <span>Dynamic /sitemap.xml Output</span>
            </h3>
            <pre
              dir="ltr"
              className="glass-obsidian-recessed p-3 num-mono text-[11px] text-[#CBD5E1] overflow-x-auto max-h-48"
            >
              {sitemapXml}
            </pre>
          </div>
          <div className="space-y-2">
            <h3 className="font-bold text-[#F8FAFC] flex items-center gap-1.5">
              <ArrowRightLeft className="h-4 w-4 text-[#FBBF24]" />
              <span>{isAr ? 'التحويلات التلقائية (301 Redirects)' : 'Auto-Generated 301 Redirects'}</span>
            </h3>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {redirects.map((r) => (
                <div
                  key={r.id}
                  dir="ltr"
                  className="glass-obsidian-recessed px-3 py-2 num-mono text-[11px] text-[#CBD5E1] flex items-center justify-between gap-2"
                >
                  <span className="truncate">{r.sourcePath} → {r.destinationPath}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#FBBF24]/14 border border-[#FBBF24]/30 text-[#FBBF24] font-bold">
                    {r.statusCode}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Article Queue */}
        <div className="lg:col-span-4 surface-card rounded-[20px] p-3.5 space-y-3">
          <Select
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as 'all' | BlogArticleStatus)}
            options={[
              { value: 'all', label: isAr ? 'كل الحالات' : 'All Statuses' },
              { value: 'published', label: isAr ? 'منشور (Published)' : 'Published' },
              { value: 'draft', label: isAr ? 'مسودة (Draft)' : 'Draft' },
              { value: 'scheduled', label: isAr ? 'مجدول (Scheduled)' : 'Scheduled' },
              { value: 'archived', label: isAr ? 'مؤرشف (Archived)' : 'Archived' },
            ]}
          />

          <div className="space-y-2 max-h-[600px] overflow-y-auto pe-1">
            {filteredArticles.map((art) => {
              const selected = activeArticle?.id === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => handleSelectArticle(art)}
                  className={`w-full text-start p-3 rounded-xl border transition cursor-pointer ${
                    selected
                      ? 'border-[#38BDF8]/55 bg-[#106BA3]/14 ring-1 ring-[#38BDF8]/25'
                      : 'glass-obsidian-recessed hover:border-[rgba(255,255,255,0.18)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <LtrNumber variant="mono" className="text-[10px] text-[#7DD3FC]">
                      {art.category}
                    </LtrNumber>
                    <div className="flex items-center gap-1">
                      {art.isFeatured && (
                        <Star className="h-3 w-3 text-[#F3D98B] fill-[#F3D98B]" />
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                          art.status === 'published'
                            ? 'bg-[#14B8A6]/14 border-[#14B8A6]/30 text-[#5EEAD4]'
                            : 'bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.10)] text-[#94A3B8]'
                        }`}
                      >
                        {art.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-bold text-[#F8FAFC] line-clamp-1">
                    {isAr ? art.titleAr || art.slug : art.titleEn || art.slug}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                    <LtrNumber variant="mono">/blog/{art.slug}</LtrNumber>
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side-by-Side Bilingual Editor */}
        <div className="lg:col-span-8 surface-card rounded-[20px] p-5 space-y-4">
          {!activeArticle ? (
            <p className="text-xs text-[#94A3B8] text-center py-12">
              {isAr ? 'اختر مقالاً أو أنشئ مقالاً جديداً' : 'Select or create an article'}
            </p>
          ) : (
            <>
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="btn-secondary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>{isAr ? 'معاينة حية' : 'Live Preview'}</span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 font-semibold text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={activeArticle.isFeatured}
                      onChange={(e) => updateDraft({ isFeatured: e.target.checked })}
                      className="accent-[#188AC2]"
                    />
                    <span>{isAr ? 'مقال الواجهة الرئيسي' : 'Featured in /blog'}</span>
                  </label>
                </div>

                {canEdit && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSave(false)}
                      className="btn-secondary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{isAr ? 'حفظ كمسودة' : 'Save Draft'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSave(true)}
                      className="btn-primary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isAr ? 'نشر وتحديث المدونة' : 'Publish & Revalidate'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Pre-publish Linter Summary */}
              <div className="glass-obsidian-recessed p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#F8FAFC]">
                  <span className="flex items-center gap-1.5">
                    {lintIssues.length === 0 ? (
                      <CheckCircle2 className="h-4 w-4 text-[#14B8A6]" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />
                    )}
                    <span>{isAr ? 'فاحص الـ SEO والقواعد قبل النشر' : 'Pre-Publish SEO & Guardrail Checker'}</span>
                  </span>
                  <LtrNumber variant="mono" className="text-[11px] text-[#94A3B8]">
                    {lintIssues.length === 0 ? 'READY' : `${lintIssues.length} checks`}
                  </LtrNumber>
                </div>
                {lintIssues.map((issue, i) => (
                  <p
                    key={`${issue.field}-${i}`}
                    className={`text-[11px] ${
                      issue.severity === 'error'
                        ? 'text-[#FDA4AF] font-semibold'
                        : 'text-[#FBBF24]'
                    }`}
                  >
                    • {isAr ? issue.messageAr : issue.messageEn}
                  </p>
                ))}
              </div>

              {/* Meta Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] text-[#94A3B8]">
                    Slug {activeArticle.status === 'published' ? '(change auto-adds 301)' : ''}
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!canEdit}
                    value={activeArticle.slug}
                    onChange={(e) => updateDraft({ slug: e.target.value })}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <div className="space-y-1">
                  <span className="text-[11px] text-[#94A3B8] block">Category</span>
                  <Select
                    disabled={!canEdit}
                    value={activeArticle.category}
                    onChange={(val) => updateDraft({ category: val as BlogCategory })}
                    options={[
                      { value: 'launch', label: 'launch' },
                      { value: 'growth', label: 'growth' },
                      { value: 'pricing', label: 'pricing' },
                      { value: 'operations', label: 'operations' },
                      { value: 'tips', label: 'tips' },
                    ]}
                  />
                </div>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#94A3B8]">Read Min</span>
                  <input
                    type="number"
                    min={1}
                    max={45}
                    disabled={!canEdit}
                    value={activeArticle.readMin}
                    onChange={(e) => updateDraft({ readMin: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
              </div>

              {/* Media & OG Dimensions */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] text-[#94A3B8]">Cover URL (16:9 WebP)</span>
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!canEdit}
                    value={activeArticle.coverWebpUrl}
                    onChange={(e) => updateDraft({ coverWebpUrl: e.target.value })}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#94A3B8]">OG Width (1200)</span>
                  <input
                    type="number"
                    disabled={!canEdit}
                    value={activeArticle.ogWidth}
                    onChange={(e) => updateDraft({ ogWidth: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#94A3B8]">OG Height (630)</span>
                  <input
                    type="number"
                    disabled={!canEdit}
                    value={activeArticle.ogHeight}
                    onChange={(e) => updateDraft({ ogHeight: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
              </div>

              {/* Side-by-Side AR (RTL) | EN (LTR) Title & Excerpt */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="glass-obsidian-recessed p-3.5 space-y-2">
                  <span className="text-[10px] num-mono font-bold text-[#7DD3FC]">AR (RTL)</span>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={!canEdit}
                    value={activeArticle.titleAr}
                    onChange={(e) => updateDraft({ titleAr: e.target.value })}
                    placeholder="عنوان المقال بالعربية"
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-bold text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                  <textarea
                    rows={2}
                    dir="rtl"
                    disabled={!canEdit}
                    value={activeArticle.excerptAr}
                    onChange={(e) => updateDraft({ excerptAr: e.target.value })}
                    placeholder="ملخص المقال بالعربية"
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div className="glass-obsidian-recessed p-3.5 space-y-2">
                  <span className="text-[10px] num-mono font-bold text-[#7DD3FC]">EN (LTR)</span>
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!canEdit}
                    value={activeArticle.titleEn}
                    onChange={(e) => updateDraft({ titleEn: e.target.value })}
                    placeholder="English Article Title"
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-bold text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                  <textarea
                    rows={2}
                    dir="ltr"
                    disabled={!canEdit}
                    value={activeArticle.excerptEn}
                    onChange={(e) => updateDraft({ excerptEn: e.target.value })}
                    placeholder="English article excerpt"
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>

              {/* Sections Builder */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#F8FAFC]">
                    {isAr ? 'أقسام المقال (blog_sections)' : 'Article Sections'}
                  </h3>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          sections: [
                            ...activeArticle.sections,
                            {
                              id: `sec-${Date.now()}`,
                              anchorId: `section-${activeArticle.sections.length + 1}`,
                              headingAr: '',
                              headingEn: '',
                              paragraphsAr: [''],
                              paragraphsEn: [''],
                              sortOrder: activeArticle.sections.length + 1,
                            },
                          ],
                        })
                      }
                      className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{isAr ? 'قسم جديد' : 'Add Section'}</span>
                    </button>
                  )}
                </div>

                {activeArticle.sections.map((sec) => (
                  <div
                    key={sec.id}
                    className="glass-obsidian-recessed p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        disabled={!canEdit}
                        value={sec.anchorId}
                        onChange={(e) => updateSection(sec.id, { anchorId: e.target.value })}
                        placeholder="anchor-id"
                        className="rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1 num-mono text-[11px] text-[#7DD3FC] outline-none focus:border-[#38BDF8]"
                      />
                      {canEdit && activeArticle.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              sections: activeArticle.sections.filter((s) => s.id !== sec.id),
                            })
                          }
                          className="btn-danger p-1.5 rounded-lg cursor-pointer"
                          aria-label="Delete section"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          dir="rtl"
                          disabled={!canEdit}
                          value={sec.headingAr}
                          onChange={(e) => updateSection(sec.id, { headingAr: e.target.value })}
                          placeholder="عنوان القسم بالعربية"
                          className="w-full rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 font-semibold text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                        />
                        <textarea
                          rows={2}
                          dir="rtl"
                          disabled={!canEdit}
                          value={sec.paragraphsAr.join('\n')}
                          onChange={(e) =>
                            updateSection(sec.id, {
                              paragraphsAr: e.target.value.split('\n'),
                            })
                          }
                          placeholder="الفقرات بالعربية"
                          className="w-full rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 text-[#CBD5E1] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          dir="ltr"
                          disabled={!canEdit}
                          value={sec.headingEn}
                          onChange={(e) => updateSection(sec.id, { headingEn: e.target.value })}
                          placeholder="Section heading EN"
                          className="w-full rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 font-semibold text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                        />
                        <textarea
                          rows={2}
                          dir="ltr"
                          disabled={!canEdit}
                          value={sec.paragraphsEn.join('\n')}
                          onChange={(e) =>
                            updateSection(sec.id, {
                              paragraphsEn: e.target.value.split('\n'),
                            })
                          }
                          placeholder="English paragraphs"
                          className="w-full rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 text-[#CBD5E1] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Live Preview Drawer */}
      {previewOpen && activeArticle && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#040813]/80 backdrop-blur-md">
          <div className="w-full max-w-2xl h-full overflow-y-auto glass-obsidian border-s border-[rgba(255,255,255,0.12)] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.08)] pb-3">
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'معاينة المقال الحية' : 'Live Article Preview'}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <LtrNumber variant="mono" className="text-xs text-[#7DD3FC] block">
              /blog/{activeArticle.slug}
            </LtrNumber>
            <h1 className="text-2xl font-extrabold heading-metallic pb-[0.12em] -mb-[0.12em]">
              {isAr ? activeArticle.titleAr : activeArticle.titleEn}
            </h1>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {isAr ? activeArticle.excerptAr : activeArticle.excerptEn}
            </p>
            <div className="space-y-4 pt-2">
              {activeArticle.sections.map((sec) => (
                <section key={sec.id} className="glass-obsidian-recessed p-4 space-y-1.5">
                  <h2 className="text-base font-bold text-[#F8FAFC]">
                    {isAr ? sec.headingAr : sec.headingEn}
                  </h2>
                  {(isAr ? sec.paragraphsAr : sec.paragraphsEn).map((p, idx) => (
                    <p key={idx} className="text-xs leading-relaxed text-[#CBD5E1]">
                      {p}
                    </p>
                  ))}
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogCmsPage;
