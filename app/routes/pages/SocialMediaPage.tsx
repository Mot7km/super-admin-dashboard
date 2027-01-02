import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart2,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  Heart,
  Image as ImageIcon,
  Link2,
  Megaphone,
  MessageCircle,
  Music2,
  Plus,
  Repeat2,
  Send,
  Share2,
  Sparkles,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  deleteSocialPostThunk,
  fetchSocialMediaThunk,
  publishSocialPostNowThunk,
  toggleSocialChannelThunk,
  upsertSocialPostThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { useToast } from '../../../src/components/common/useToast';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import { SpotlightCard } from '../../../src/components/ui/SpotlightCard';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type {
  SocialPlatform,
  SocialPostItem,
  SocialPostStatus,
} from '../../../src/types/superAdmin';

type SocialTab = 'composer' | 'calendar' | 'accounts';

const PLATFORM_META: Record<
  SocialPlatform,
  { name: string; badgeCls: string; charLimit: number; hintEn: string; hintAr: string }
> = {
  facebook: {
    name: 'Facebook',
    badgeCls: 'bg-[#38BDF8]/14 text-[#7DD3FC] border-[#38BDF8]/30',
    charLimit: 2000,
    hintEn: 'Text + link card + media',
    hintAr: 'نص + بطاقة رابط + صورة',
  },
  instagram: {
    name: 'Instagram',
    badgeCls: 'bg-[#FDA4AF]/14 text-[#FDA4AF] border-[#F43F5E]/30',
    charLimit: 2200,
    hintEn: 'Visual-first square/4:5 feed',
    hintAr: 'الصورة أولاً ثم النص',
  },
  tiktok: {
    name: 'TikTok',
    badgeCls: 'bg-[#5EEAD4]/14 text-[#5EEAD4] border-[#14B8A6]/30',
    charLimit: 2200,
    hintEn: '9:16 vertical overlay',
    hintAr: 'عرض عمودي 9:16',
  },
  linkedin: {
    name: 'LinkedIn',
    badgeCls: 'bg-[#818CF8]/14 text-[#A5B4FC] border-[#818CF8]/30',
    charLimit: 3000,
    hintEn: 'B2B post + CTA preview',
    hintAr: 'منشور احترافي للأعمال',
  },
  x: {
    name: 'X (Twitter)',
    badgeCls: 'bg-[rgba(255,255,255,0.08)] text-[#F8FAFC] border-[rgba(255,255,255,0.18)]',
    charLimit: 280,
    hintEn: '280-char microblog limit',
    hintAr: 'حد أقصى 280 حرفاً',
  },
};

interface PostTemplate {
  id: string;
  labelEn: string;
  labelAr: string;
  title: string;
  captionAr: string;
  captionEn: string;
  hashtags: string;
  ctaUrl: string;
  mediaUrl: string;
}

const POST_TEMPLATES: PostTemplate[] = [
  {
    id: 'ai_import',
    labelEn: 'AI Menu Importer',
    labelAr: 'استيراد المنيو بالـ AI',
    title: 'AI Menu Importer 60s',
    captionAr:
      'صوّر منيو مطعمك الورقي وذكاء متحكم هيحوله لمنيو رقمي احترافي بالأسعار والإضافات في أقل من 60 ثانية.',
    captionEn:
      'Snap a photo of your paper menu and Mot7km AI turns it into a live digital menu with prices & add-ons in under 60 seconds.',
    hashtags: '#Mot7km #منيو_رقمي #مطاعم_مصر',
    ctaUrl: 'https://mot7km.store/demo',
    mediaUrl: 'https://mot7km.store/features/feat-ai-import.webp',
  },
  {
    id: 'whatsapp_zero',
    labelEn: '0% Commission Orders',
    labelAr: 'طلبات واتساب 0% عمولة',
    title: '0% Commission WhatsApp Ordering',
    captionAr:
      'استقبل طلبات مطعمك مباشرة على واتساب بدون أي عمولات (0% عمولة) ووفّر آلاف الجنيهات شهرياً.',
    captionEn:
      'Take direct restaurant orders on WhatsApp with 0% commission and keep 100% of your margins.',
    hashtags: '#Mot7km #طلبات_واتساب #كافيهات',
    ctaUrl: 'https://mot7km.store/pricing',
    mediaUrl: 'https://mot7km.store/features/feat-whatsapp.webp',
  },
  {
    id: 'qr_dining',
    labelEn: 'QR Table Ordering',
    labelAr: 'منيو QR للطاولات',
    title: 'QR Table Menu Experience',
    captionAr:
      'ارفع مبيعات الطاولات بمنيو QR سريع يعرض صور أطباقك، الإضافات، وتفاصيل السعرات بألوان مطعمك.',
    captionEn:
      'Boost table check sizes with a fast branded QR menu showcasing photos, add-ons, and instant ordering.',
    hashtags: '#Mot7km #QRMenu #مطاعم',
    ctaUrl: 'https://mot7km.store/features',
    mediaUrl: 'https://mot7km.store/features/feat-menu.webp',
  },
];

function containsArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function getPostBody(post: SocialPostItem, preferAr: boolean): string {
  if (preferAr) return post.captionAr || post.captionEn || '';
  return post.captionEn || post.captionAr || '';
}

function formatScheduleOffset(daysAhead: number, hour = 14): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

function createEmptyPost(): SocialPostItem {
  return {
    id: '',
    title: '',
    captionAr: '',
    captionEn: '',
    mediaUrl: '',
    hashtags: '#Mot7km #منيو_رقمي #مطاعم_مصر',
    ctaUrl: 'https://mot7km.store/demo',
    platforms: ['facebook', 'instagram', 'tiktok', 'linkedin'],
    platformOverrides: {},
    status: 'scheduled',
    scheduledAt: formatScheduleOffset(1, 14),
    publishedAt: null,
    createdAt: new Date().toISOString(),
  };
}

const SocialMediaPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { showToast } = useToast();
  const dispatch = useAppDispatch();

  const channels = useAppSelector((state) => state.superAdmin.socialChannels);
  const posts = useAppSelector((state) => state.superAdmin.socialPosts);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: SocialTab =
    rawTab === 'calendar' || rawTab === 'accounts' ? rawTab : 'composer';

  const [draft, setDraft] = useState<SocialPostItem>(() => createEmptyPost());
  const [composerDir, setComposerDir] = useState<'auto' | 'rtl' | 'ltr'>('auto');
  const [previewPlatform, setPreviewPlatform] = useState<SocialPlatform>('instagram');
  const [showOverrideInput, setShowOverrideInput] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | SocialPostStatus>('all');
  const [search, setSearch] = useState('');
  const [mediaBroken, setMediaBroken] = useState(false);

  useEffect(() => {
    if (channels.length === 0 && posts.length === 0) {
      void dispatch(fetchSocialMediaThunk());
    }
  }, [dispatch, channels.length, posts.length]);

  const connectedPlatforms = useMemo(
    () => channels.filter((c) => c.isConnected).map((c) => c.platform),
    [channels]
  );

  const totalFollowers = useMemo(
    () => channels.reduce((s, c) => s + (c.isConnected ? c.followersCount : 0), 0),
    [channels]
  );

  const scheduledCount = useMemo(
    () => posts.filter((p) => p.status === 'scheduled').length,
    [posts]
  );

  const publishedCount = useMemo(
    () => posts.filter((p) => p.status === 'published').length,
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.captionAr.toLowerCase().includes(q) ||
        p.captionEn.toLowerCase().includes(q) ||
        p.hashtags.toLowerCase().includes(q)
      );
    });
  }, [posts, statusFilter, search]);

  const mainCaption = getPostBody(draft, isAr);

  const resolvedDir: 'rtl' | 'ltr' =
    composerDir === 'auto'
      ? containsArabic(mainCaption)
        ? 'rtl'
        : isAr && !mainCaption
          ? 'rtl'
          : 'ltr'
      : composerDir;

  const updateMainCaption = (value: string) => {
    const looksArabic = containsArabic(value);
    setDraft((prev) => ({
      ...prev,
      captionAr: looksArabic || (isAr && !prev.captionEn) ? value : '',
      captionEn: !looksArabic && !(isAr && !value) ? value : '',
    }));
  };

  const togglePlatform = (platform: SocialPlatform) => {
    setDraft((prev) => {
      const exists = prev.platforms.includes(platform);
      const next = exists
        ? prev.platforms.filter((p) => p !== platform)
        : [...prev.platforms, platform];
      if (!exists) setPreviewPlatform(platform);
      return { ...prev, platforms: next };
    });
  };

  const applyTemplate = (tpl: PostTemplate) => {
    setMediaBroken(false);
    setDraft((prev) => ({
      ...prev,
      title: tpl.title,
      captionAr: isAr ? tpl.captionAr : '',
      captionEn: isAr ? '' : tpl.captionEn,
      hashtags: tpl.hashtags,
      ctaUrl: tpl.ctaUrl,
      mediaUrl: tpl.mediaUrl,
      platformOverrides: {},
    }));
  };

  const handleSavePost = async (targetStatus: SocialPostStatus) => {
    if (!mainCaption.trim()) {
      showToast(
        isAr ? 'اكتب نص المنشور أولاً' : 'Please enter a post caption first',
        'error'
      );
      return;
    }
    if (draft.platforms.length === 0) {
      showToast(
        isAr ? 'اختر منصة واحدة على الأقل' : 'Select at least one platform',
        'error'
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const looksArabic = containsArabic(mainCaption);
    const payload: SocialPostItem = {
      ...draft,
      id: draft.id || `soc-${Date.now()}`,
      title: draft.title.trim() || mainCaption.trim().slice(0, 42),
      captionAr: looksArabic ? mainCaption : draft.captionAr,
      captionEn: !looksArabic ? mainCaption : draft.captionEn,
      status: targetStatus,
      scheduledAt:
        targetStatus === 'scheduled'
          ? draft.scheduledAt
            ? new Date(draft.scheduledAt).toISOString()
            : new Date(Date.now() + 86_400_000).toISOString()
          : null,
      publishedAt: targetStatus === 'published' ? nowIso : null,
    };

    await dispatch(upsertSocialPostThunk(payload));
    setDraft(createEmptyPost());
    setMediaBroken(false);
    setShowOverrideInput(false);
    showToast(
      targetStatus === 'published'
        ? isAr
          ? `تم النشر على ${payload.platforms.length} منصات`
          : `Published to ${payload.platforms.length} platforms`
        : targetStatus === 'scheduled'
          ? isAr
            ? 'تمت جدولة المنشور بنجاح'
            : 'Post scheduled across selected platforms'
          : isAr
            ? 'تم حفظ المسودة'
            : 'Draft saved',
      'success'
    );
    setSearchParams({ tab: 'calendar' });
  };

  const activeOverride = draft.platformOverrides?.[previewPlatform];
  const previewText =
    activeOverride !== undefined
      ? activeOverride
      : mainCaption ||
        (isAr
          ? 'ابدأ بكتابة منشورك أو اختر قالباً جاهزاً لمعاينة شكله الحقيقي على المنصة...'
          : 'Start writing your post or pick a template to preview how it looks on this platform...');

  const previewChannel = channels.find((c) => c.platform === previewPlatform);
  const previewHandle = previewChannel?.handle || '@mot7km.eg';
  const charLimit = PLATFORM_META[previewPlatform].charLimit;
  const fullPreviewLength =
    previewText.length + (draft.hashtags ? draft.hashtags.length + 1 : 0);
  const overLimit = fullPreviewLength > charLimit;

  const ctaDomain = useMemo(() => {
    if (!draft.ctaUrl) return 'mot7km.store';
    try {
      return new URL(draft.ctaUrl).hostname.replace(/^www\./, '').toUpperCase();
    } catch {
      return 'MOT7KM.STORE';
    }
  }, [draft.ctaUrl]);

  const setPlatformOverride = (platform: SocialPlatform, text: string | undefined) => {
    setDraft((prev) => {
      const nextOverrides = { ...(prev.platformOverrides || {}) };
      if (text === undefined) {
        delete nextOverrides[platform];
      } else {
        nextOverrides[platform] = text;
      }
      return { ...prev, platformOverrides: nextOverrides };
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'إدارة السوشيال ميديا' : 'Social Media Manager'}
        subtitle={
          isAr
            ? 'اكتب منشوراً واحداً، عاينه بتصميم كل منصة الحقيقي، وجدوله للنشر التلقائي.'
            : 'Write one post, preview each platform layout, and schedule or publish across channels.'
        }
        icon={Share2}
        iconVariant="cyan"
        badges={[
          {
            text: `${connectedPlatforms.length}/${channels.length} ${isAr ? 'متصلة' : 'connected'}`,
            variant: 'success',
            isLive: true,
          },
          {
            text: `${scheduledCount} ${isAr ? 'مجدول' : 'scheduled'}`,
            variant: 'primary',
          },
        ]}
      >
        {activeTab !== 'composer' && (
          <button
            type="button"
            onClick={() => {
              setDraft(createEmptyPost());
              setMediaBroken(false);
              setShowOverrideInput(false);
              setSearchParams({ tab: 'composer' });
            }}
            className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isAr ? 'منشور جديد' : 'New Post'}</span>
          </button>
        )}
      </PageHeader>

      {/* Top KPI Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <TelemetryKpiCard
          title={isAr ? 'المنصات المتصلة' : 'Connected Channels'}
          value={`${connectedPlatforms.length} / ${channels.length}`}
          subValue={isAr ? 'حسابات Mot7km المربوطة' : 'Active social accounts'}
          icon={Link2}
          variant="cyan"
          isActive={activeTab === 'accounts'}
          onClick={() => setSearchParams({ tab: 'accounts' })}
        />
        <TelemetryKpiCard
          title={isAr ? 'منشورات مجدولة' : 'Scheduled Queue'}
          value={scheduledCount}
          subValue={isAr ? 'تُنشر تلقائياً في موعدها' : 'Queued for auto-publish'}
          icon={Calendar}
          variant="primary"
          isActive={activeTab === 'calendar' && statusFilter === 'scheduled'}
          onClick={() => {
            setStatusFilter('scheduled');
            setSearchParams({ tab: 'calendar' });
          }}
        />
        <TelemetryKpiCard
          title={isAr ? 'منشورات منشورة' : 'Published Posts'}
          value={publishedCount}
          subValue={isAr ? 'تم نشرها عبر المنصات' : 'Live across channels'}
          icon={CheckCircle2}
          variant="success"
          isActive={activeTab === 'calendar' && statusFilter === 'published'}
          onClick={() => {
            setStatusFilter('published');
            setSearchParams({ tab: 'calendar' });
          }}
        />
        <TelemetryKpiCard
          title={isAr ? 'إجمالي المتابعين' : 'Connected Audience'}
          value={totalFollowers.toLocaleString()}
          subValue={isAr ? 'مجموع المتابعين المتصلين' : 'Combined follower reach'}
          icon={Users}
          variant="warning"
        />
      </div>

      {/* Clear Workspace Divider & Section Switcher (separates KPIs from active section) */}
      <div className="surface-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-[rgba(255,255,255,0.08)]">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
          <div>
            <p className="text-xs font-bold text-[#F8FAFC]">
              {activeTab === 'composer'
                ? isAr
                  ? 'مساحة كتابة ومعاينة المنشور الموحد'
                  : 'Unified Post Composer & Platform Preview'
                : activeTab === 'calendar'
                  ? isAr
                    ? 'طابور المنشورات المجدولة والمنشورة'
                    : 'Scheduled & Published Posts Queue'
                  : isAr
                    ? 'إدارة القنوات والحسابات المتصلة'
                    : 'Connected Channels & Account Sync'}
            </p>
            <p className="text-[11px] text-[#94A3B8]">
              {activeTab === 'composer'
                ? isAr
                  ? 'اكتب المحتوى مرة واحدة مع إمكانية تخصيص نص منصة محددة عند الحاجة.'
                  : 'Write your post once; optionally override copy for a specific platform like X.'
                : activeTab === 'calendar'
                  ? isAr
                    ? `${filteredPosts.length} منشور في العرض الحالي`
                    : `${filteredPosts.length} posts in current view`
                  : isAr
                    ? `${connectedPlatforms.length} منصات مفعلة للنشر التلقائي`
                    : `${connectedPlatforms.length} channels enabled for auto-publishing`}
            </p>
          </div>
        </div>

        <SegmentedControl<SocialTab>
          selectedValue={activeTab}
          onChange={(tab) => setSearchParams({ tab })}
          options={[
            { value: 'composer', label: isAr ? 'إنشاء منشور' : 'Composer' },
            { value: 'calendar', label: isAr ? `الطابور (${posts.length})` : `Queue (${posts.length})` },
            {
              value: 'accounts',
              label: isAr
                ? `القنوات (${connectedPlatforms.length}/${channels.length})`
                : `Channels (${connectedPlatforms.length}/${channels.length})`,
            },
          ]}
        />
      </div>

      {/* ─── TAB 1: UNIFIED COMPOSER & AUTHENTIC PLATFORM PREVIEW ────────────── */}
      {activeTab === 'composer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Realistic Single-Post Composer */}
          <SpotlightCard variant="sky" className="lg:col-span-7">
            <div className="p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                <div>
                  <h2 className="text-sm font-bold text-[#F8FAFC]">
                    {draft.id
                      ? isAr
                        ? 'تعديل المنشور'
                        : 'Edit Post'
                      : isAr
                        ? 'كتابة منشور موحد'
                        : 'Compose Post'}
                  </h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    {isAr
                      ? 'اكتب بالعربية أو الإنجليزية في مربع واحد كما تنشره فعلياً.'
                      : 'Write in Arabic or English in a single realistic composer.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, platforms: connectedPlatforms }))}
                  className="btn-secondary px-3 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                >
                  {isAr ? 'تحديد كل المتصل' : 'Select All Connected'}
                </button>
              </div>

              {/* 1-Click Mot7km Campaign Templates */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#94A3B8] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{isAr ? 'قوالب حملات Mot7km:' : 'Mot7km Campaign Templates:'}</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {POST_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="rounded-xl border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.04)] hover:bg-[#38BDF8]/14 hover:border-[#38BDF8]/40 px-3 py-1.5 text-[11px] font-semibold text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      {isAr ? tpl.labelAr : tpl.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              {/* Platform Selector Chips */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#94A3B8] block">
                  {isAr ? 'النشر على المنصات:' : 'Publish to Platforms:'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PLATFORM_META) as SocialPlatform[]).map((p) => {
                    const active = draft.platforms.includes(p);
                    const ch = channels.find((c) => c.platform === p);
                    const isConn = ch ? ch.isConnected : true;
                    const hasOverride = draft.platformOverrides?.[p] !== undefined;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => togglePlatform(p)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'border-[#38BDF8] bg-[#106BA3]/22 text-[#F8FAFC] shadow-[0_0_12px_rgba(56,189,248,0.18)]'
                            : 'glass-obsidian-recessed text-[#94A3B8] hover:text-[#F8FAFC]'
                        }`}
                      >
                        <span>{PLATFORM_META[p].name}</span>
                        {hasOverride && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" title="Custom copy" />
                        )}
                        {!isConn && (
                          <span className="text-[10px] text-[#FBBF24]">
                            ({isAr ? 'غير متصل' : 'off'})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Single Realistic Caption Input + Direction Toggle */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#94A3B8]">
                    {isAr ? 'نص المنشور' : 'Post Caption'}
                  </span>
                  <div className="flex items-center gap-1">
                    {(['auto', 'rtl', 'ltr'] as const).map((dirOpt) => (
                      <button
                        key={dirOpt}
                        type="button"
                        onClick={() => setComposerDir(dirOpt)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase cursor-pointer ${
                          composerDir === dirOpt
                            ? 'bg-[#38BDF8]/20 text-[#7DD3FC]'
                            : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                        }`}
                      >
                        {dirOpt}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={5}
                  dir={resolvedDir}
                  value={mainCaption}
                  onChange={(e) => updateMainCaption(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اكتب نص المنشور هنا (عربي أو إنجليزي)...'
                      : 'Write your post caption here (Arabic or English)...'
                  }
                  className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3.5 py-2.5 text-xs leading-relaxed text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </div>

              {/* Optional Per-Platform Copy Override */}
              <div className="glass-obsidian-recessed rounded-xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#CBD5E1]">
                    {isAr
                      ? `تخصيص نص مختلف لـ ${PLATFORM_META[previewPlatform].name}؟`
                      : `Customize copy only for ${PLATFORM_META[previewPlatform].name}?`}
                  </span>
                  <div className="flex items-center gap-2">
                    {activeOverride !== undefined && (
                      <button
                        type="button"
                        onClick={() => {
                          setPlatformOverride(previewPlatform, undefined);
                          setShowOverrideInput(false);
                        }}
                        className="text-[11px] text-[#FDA4AF] hover:underline cursor-pointer"
                      >
                        {isAr ? 'استخدام النص الموحد' : 'Reset to shared'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (activeOverride === undefined) {
                          setPlatformOverride(
                            previewPlatform,
                            mainCaption.slice(0, charLimit)
                          );
                          setShowOverrideInput(true);
                        } else {
                          setShowOverrideInput((v) => !v);
                        }
                      }}
                      className="btn-secondary px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                    >
                      {activeOverride !== undefined
                        ? showOverrideInput
                          ? isAr
                            ? 'إخفاء التخصيص'
                            : 'Hide Override'
                          : isAr
                            ? 'تعديل التخصيص'
                            : 'Edit Override'
                        : isAr
                          ? 'تخصيص لهذه المنصة'
                          : 'Customize'}
                    </button>
                  </div>
                </div>
                {(showOverrideInput || activeOverride !== undefined) && (
                  <textarea
                    rows={3}
                    dir={containsArabic(activeOverride ?? mainCaption) ? 'rtl' : 'ltr'}
                    value={activeOverride ?? mainCaption}
                    onChange={(e) => setPlatformOverride(previewPlatform, e.target.value)}
                    className="w-full rounded-xl border border-[#38BDF8]/35 bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-[11px] text-[#94A3B8]">
                    {isAr ? 'عنوان الحملة (داخلي)' : 'Campaign Title (internal)'}
                  </span>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder={isAr ? 'مثال: عرض رمضان' : 'e.g. Q1 Menu Launch'}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-[11px] text-[#94A3B8]">
                    {isAr ? 'الهاشتاجات' : 'Hashtags'}
                  </span>
                  <input
                    type="text"
                    value={draft.hashtags}
                    onChange={(e) => setDraft({ ...draft, hashtags: e.target.value })}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-[11px] text-[#94A3B8]">
                    {isAr ? 'رابط الدعوة (CTA URL)' : 'CTA Link'}
                  </span>
                  <input
                    type="url"
                    dir="ltr"
                    value={draft.ctaUrl}
                    onChange={(e) => setDraft({ ...draft, ctaUrl: e.target.value })}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-[11px] text-[#94A3B8]">
                    {isAr ? 'رابط الصورة / الفيديو' : 'Media URL (Image / Video)'}
                  </span>
                  <input
                    type="url"
                    dir="ltr"
                    value={draft.mediaUrl}
                    onChange={(e) => {
                      setMediaBroken(false);
                      setDraft({ ...draft, mediaUrl: e.target.value });
                    }}
                    placeholder="https://mot7km.store/features/..."
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                </label>
              </div>

              {/* Schedule Time & Presets */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                  <span>{isAr ? 'موعد الجدولة (توقيت القاهرة)' : 'Schedule Time (Cairo Time)'}</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, scheduledAt: formatScheduleOffset(0, 20) })
                      }
                      className="rounded-lg bg-[rgba(255,255,255,0.05)] hover:bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] text-[#7DD3FC] cursor-pointer"
                    >
                      {isAr ? 'اليوم 8م' : 'Today 8 PM'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, scheduledAt: formatScheduleOffset(1, 14) })
                      }
                      className="rounded-lg bg-[rgba(255,255,255,0.05)] hover:bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] text-[#7DD3FC] cursor-pointer"
                    >
                      {isAr ? 'غداً 2م' : 'Tomorrow 2 PM'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, scheduledAt: formatScheduleOffset(3, 18) })
                      }
                      className="rounded-lg bg-[rgba(255,255,255,0.05)] hover:bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] text-[#7DD3FC] cursor-pointer"
                    >
                      {isAr ? '+3 أيام' : '+3 Days'}
                    </button>
                  </div>
                </div>
                <input
                  type="datetime-local"
                  value={draft.scheduledAt ? draft.scheduledAt.slice(0, 16) : ''}
                  onChange={(e) => setDraft({ ...draft, scheduledAt: e.target.value })}
                  className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[rgba(255,255,255,0.08)]">
                <button
                  type="button"
                  onClick={() => void handleSavePost('draft')}
                  className="btn-secondary min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'حفظ كمسودة' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSavePost('scheduled')}
                  className="btn-secondary min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#7DD3FC] border-[#38BDF8]/35 cursor-pointer"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{isAr ? 'جدولة للنشر' : 'Schedule Post'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSavePost('published')}
                  className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isAr ? 'نشر الآن للكل' : 'Publish Now'}</span>
                </button>
              </div>
            </div>
          </SpotlightCard>

          {/* Right 5 cols: Platform-Authentic Live Preview */}
          <SpotlightCard variant="default" className="lg:col-span-5">
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                <div>
                  <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-[#38BDF8]" />
                    <span>{isAr ? 'معاينة المنصة الحقيقية' : 'Platform Live Preview'}</span>
                  </h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    {isAr
                      ? PLATFORM_META[previewPlatform].hintAr
                      : PLATFORM_META[previewPlatform].hintEn}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-mono tabular-nums px-2.5 py-1 rounded-full ${
                    overLimit
                      ? 'bg-[#F43F5E]/15 text-[#FDA4AF] border border-[#F43F5E]/30'
                      : 'bg-[rgba(255,255,255,0.06)] text-[#94A3B8]'
                  }`}
                >
                  {fullPreviewLength}/{charLimit}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(draft.platforms.length > 0
                  ? draft.platforms
                  : (['instagram'] as SocialPlatform[])
                ).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreviewPlatform(p)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                      previewPlatform === p
                        ? 'border-[#38BDF8] bg-[#106BA3]/22 text-[#F8FAFC]'
                        : 'glass-obsidian-recessed text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {PLATFORM_META[p].name}
                  </button>
                ))}
              </div>

              {overLimit && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F43F5E]/12 border border-[#F43F5E]/30 px-3 py-2 text-[11px] text-[#FDA4AF]">
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {isAr
                        ? `يتجاوز حد ${PLATFORM_META[previewPlatform].name} (${charLimit} حرف)`
                        : `Over ${PLATFORM_META[previewPlatform].name} ${charLimit}-char limit`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const maxBody = Math.max(40, charLimit - (draft.hashtags.length + 2));
                      setPlatformOverride(previewPlatform, previewText.slice(0, maxBody));
                      setShowOverrideInput(true);
                    }}
                    className="rounded-lg bg-[#F43F5E]/20 hover:bg-[#F43F5E]/30 px-2 py-0.5 font-semibold text-[#FFE4E6] cursor-pointer shrink-0"
                  >
                    {isAr ? 'قصّ تلقائي' : 'Auto-trim'}
                  </button>
                </div>
              )}

              {/* Platform-Specific Rendered Mockup */}
              <PlatformMockupPreview
                platform={previewPlatform}
                handle={previewHandle}
                text={previewText}
                hashtags={draft.hashtags}
                mediaUrl={draft.mediaUrl}
                mediaBroken={mediaBroken}
                onMediaError={() => setMediaBroken(true)}
                ctaUrl={draft.ctaUrl}
                ctaDomain={ctaDomain}
                isAr={isAr}
              />
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* ─── TAB 2: SCHEDULED & PUBLISHED POSTS QUEUE ────────────────────────── */}
      {activeTab === 'calendar' && (
        <div className="surface-card rounded-[20px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث في المنشورات...' : 'Search posts or hashtags...'}
              className="w-full sm:w-72 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
            />
            <SegmentedControl<'all' | SocialPostStatus>
              selectedValue={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: isAr ? 'الكل' : 'All' },
                { value: 'scheduled', label: isAr ? 'مجدول' : 'Scheduled' },
                { value: 'published', label: isAr ? 'منشور' : 'Published' },
                { value: 'draft', label: isAr ? 'مسودة' : 'Draft' },
              ]}
            />
          </div>

          {filteredPosts.length === 0 ? (
            <div className="glass-obsidian-recessed rounded-2xl p-10 text-center text-xs text-[#94A3B8]">
              {isAr ? 'لا توجد منشورات مطابقة' : 'No matching posts'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className="glass-obsidian-recessed rounded-2xl p-4 space-y-3 border border-[rgba(255,255,255,0.08)]"
                >
                  <div className="flex items-start gap-3">
                    {post.mediaUrl && (
                      <img
                        src={post.mediaUrl}
                        alt={post.title}
                        className="h-14 w-14 rounded-xl object-cover border border-[rgba(255,255,255,0.1)] shrink-0 bg-[#060B18]"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#F8FAFC] truncate">
                            {post.title}
                          </h3>
                          <p className="text-[11px] text-[#94A3B8] mt-0.5 tabular-nums">
                            {post.status === 'published' && post.publishedAt
                              ? `${isAr ? 'نُشر:' : 'Published:'} ${new Date(post.publishedAt).toLocaleString()}`
                              : post.scheduledAt
                                ? `${isAr ? 'مجدول:' : 'Scheduled:'} ${new Date(post.scheduledAt).toLocaleString()}`
                                : isAr
                                  ? 'مسودة'
                                  : 'Draft'}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase shrink-0 ${
                            post.status === 'published'
                              ? 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                              : post.status === 'scheduled'
                                ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                                : 'bg-[rgba(255,255,255,0.08)] text-[#CBD5E1]'
                          }`}
                        >
                          {post.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {post.platforms.map((p) => (
                      <span
                        key={p}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${PLATFORM_META[p].badgeCls}`}
                      >
                        {PLATFORM_META[p].name}
                      </span>
                    ))}
                  </div>

                  <p className="text-xs text-[#CBD5E1] line-clamp-2">
                    {getPostBody(post, isAr)}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[rgba(255,255,255,0.06)]">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMediaBroken(false);
                          setShowOverrideInput(false);
                          setDraft({
                            ...post,
                            scheduledAt: post.scheduledAt ? post.scheduledAt.slice(0, 16) : null,
                          });
                          setSearchParams({ tab: 'composer' });
                        }}
                        className="btn-secondary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMediaBroken(false);
                          setShowOverrideInput(false);
                          setDraft({
                            ...post,
                            id: '',
                            title: `${post.title} (Copy)`,
                            status: 'draft',
                            publishedAt: null,
                          });
                          setSearchParams({ tab: 'composer' });
                        }}
                        className="btn-secondary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{isAr ? 'نسخ' : 'Duplicate'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {post.status !== 'published' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await dispatch(publishSocialPostNowThunk(post.id));
                            showToast(
                              isAr ? 'تم نشر المنشور الآن' : 'Post published now',
                              'success'
                            );
                          }}
                          className="btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                        >
                          <Send className="h-3 w-3" />
                          <span>{isAr ? 'نشر الآن' : 'Publish Now'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatch(deleteSocialPostThunk(post.id));
                          showToast(isAr ? 'تم حذف المنشور' : 'Post deleted', 'info');
                        }}
                        className="btn-danger rounded-xl p-1.5 cursor-pointer"
                        aria-label={isAr ? 'حذف' : 'Delete'}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 3: CONNECTED CHANNELS ───────────────────────────────────────── */}
      {activeTab === 'accounts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {channels.map((ch) => (
            <SpotlightCard key={ch.platform} variant={ch.isConnected ? 'sky' : 'default'}>
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${PLATFORM_META[ch.platform].badgeCls}`}
                    >
                      {ch.label}
                    </span>
                    <p className="text-sm font-bold text-[#F8FAFC] mt-2 font-mono">{ch.handle}</p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      {isAr
                        ? `الحد: ${PLATFORM_META[ch.platform].charLimit} حرف`
                        : `Limit: ${PLATFORM_META[ch.platform].charLimit} chars`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(
                        toggleSocialChannelThunk({
                          platform: ch.platform,
                          isConnected: !ch.isConnected,
                        })
                      );
                      showToast(
                        !ch.isConnected
                          ? isAr
                            ? `تم ربط ${ch.label}`
                            : `Connected ${ch.label}`
                          : isAr
                            ? `تم فصل ${ch.label}`
                            : `Disconnected ${ch.label}`,
                        'info'
                      );
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      ch.isConnected
                        ? 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                        : 'bg-[rgba(255,255,255,0.06)] text-[#94A3B8]'
                    }`}
                  >
                    {ch.isConnected ? (isAr ? 'متصل' : 'Connected') : isAr ? 'موقوف' : 'Paused'}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-[#94A3B8] pt-2 border-t border-[rgba(255,255,255,0.06)] tabular-nums">
                  <span>
                    <LtrNumber variant="mono" className="font-bold text-[#F8FAFC]">
                      {ch.followersCount.toLocaleString()}
                    </LtrNumber>{' '}
                    {isAr ? 'متابع' : 'followers'}
                  </span>
                  <a
                    href={ch.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#7DD3FC] hover:underline"
                  >
                    <span>{isAr ? 'فتح الحساب' : 'Open Profile'}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}
    </div>
  );
};

interface PlatformMockupPreviewProps {
  platform: SocialPlatform;
  handle: string;
  text: string;
  hashtags: string;
  mediaUrl: string;
  mediaBroken: boolean;
  onMediaError: () => void;
  ctaUrl: string;
  ctaDomain: string;
  isAr: boolean;
}

const PlatformMockupPreview = ({
  platform,
  handle,
  text,
  hashtags,
  mediaUrl,
  mediaBroken,
  onMediaError,
  ctaUrl,
  ctaDomain,
  isAr,
}: PlatformMockupPreviewProps) => {
  const dir = containsArabic(text) ? 'rtl' : 'ltr';

  const renderMedia = (aspectCls: string) => {
    if (mediaUrl && !mediaBroken) {
      return (
        <div className={`relative overflow-hidden bg-[#060B18] ${aspectCls}`}>
          <img
            src={mediaUrl}
            alt="Post media preview"
            onError={onMediaError}
            className="h-full w-full object-cover"
          />
        </div>
      );
    }
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-[#060B18] border border-dashed border-[rgba(255,255,255,0.12)] text-[#64748B] ${aspectCls}`}
      >
        <ImageIcon className="h-5 w-5" />
        <span className="text-[11px]">
          {mediaBroken
            ? isAr
              ? 'تعذر تحميل الصورة'
              : 'Image failed to load'
            : isAr
              ? 'أضف رابط صورة أو اختر قالباً'
              : 'Add media URL or pick a template'}
        </span>
      </div>
    );
  };

  if (platform === 'instagram') {
    return (
      <div className="rounded-2xl border border-[rgba(255,255,255,0.10)] bg-[#090E1C] overflow-hidden">
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-full bg-[#0A1124] border border-[#FDA4AF]/40 p-1">
              <img
                src="/assets/logo/Mot7km_Logo.png"
                alt="Mot7km"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-[#F8FAFC] leading-tight">{handle}</p>
              <p className="text-[10px] text-[#94A3B8]">Cairo, Egypt</p>
            </div>
          </div>
          <span className="text-xs text-[#94A3B8]">•••</span>
        </div>

        {renderMedia('aspect-[4/3] w-full')}

        <div className="p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[#E2E8F0]">
            <div className="flex items-center gap-3.5">
              <Heart className="h-4 w-4" />
              <MessageCircle className="h-4 w-4" />
              <Send className="h-4 w-4" />
            </div>
            <Bookmark className="h-4 w-4" />
          </div>
          <p dir={dir} className="text-xs text-[#E2E8F0] whitespace-pre-line leading-relaxed">
            <span className="font-bold text-[#F8FAFC] me-1.5">{handle}</span>
            {text}
          </p>
          {hashtags && <p className="text-[11px] text-[#7DD3FC]">{hashtags}</p>}
        </div>
      </div>
    );
  }

  if (platform === 'tiktok') {
    return (
      <div className="mx-auto max-w-[290px] rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#050814] overflow-hidden relative aspect-[9/14] flex flex-col justify-end">
        <div className="absolute inset-0">
          {mediaUrl && !mediaBroken ? (
            <img
              src={mediaUrl}
              alt="TikTok preview"
              onError={onMediaError}
              className="h-full w-full object-cover opacity-80"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-b from-[#0C1732] via-[#070C1B] to-[#050814] flex items-center justify-center">
              <ImageIcon className="h-8 w-8 text-[#475569]" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
        </div>

        <div className="relative z-10 flex items-end justify-between gap-2 p-3.5">
          <div dir={dir} className="min-w-0 flex-1 space-y-1.5">
            <p className="text-xs font-bold text-[#F8FAFC]">{handle}</p>
            <p className="text-[11px] text-[#E2E8F0] line-clamp-3 leading-snug">{text}</p>
            {hashtags && <p className="text-[10px] text-[#5EEAD4] truncate">{hashtags}</p>}
            <p className="text-[10px] text-[#CBD5E1] flex items-center gap-1 pt-0.5">
              <Music2 className="h-3 w-3 shrink-0" />
              <span className="truncate">Original Sound · Mot7km</span>
            </p>
          </div>
          <div className="flex flex-col items-center gap-3 text-[#F8FAFC] shrink-0 pb-1">
            <Heart className="h-5 w-5" />
            <MessageCircle className="h-5 w-5" />
            <Bookmark className="h-5 w-5" />
            <Share2 className="h-5 w-5" />
          </div>
        </div>
      </div>
    );
  }

  if (platform === 'x') {
    const xPreview = text.slice(0, 280);
    const truncated = text.length > 280;
    return (
      <div className="rounded-2xl border border-[rgba(255,255,255,0.10)] bg-[#090E1C] p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <div className="h-9 w-9 rounded-full bg-[#0A1124] border border-[rgba(255,255,255,0.15)] p-1.5 shrink-0">
            <img
              src="/assets/logo/Mot7km_Logo.png"
              alt="Mot7km"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-[#F8FAFC]">Mot7km</span>
              <span className="text-[#94A3B8] font-mono text-[11px] truncate">
                {handle} · now
              </span>
            </div>
            <p dir={dir} className="text-xs text-[#E2E8F0] whitespace-pre-line leading-relaxed">
              {xPreview}
              {truncated && <span className="text-[#FDA4AF]">…</span>}
            </p>
            {hashtags && <p className="text-[11px] text-[#38BDF8]">{hashtags}</p>}
            {mediaUrl && renderMedia('aspect-video w-full rounded-xl')}
            <div className="flex items-center justify-between pt-1 text-[#94A3B8]">
              <MessageCircle className="h-3.5 w-3.5" />
              <Repeat2 className="h-3.5 w-3.5" />
              <Heart className="h-3.5 w-3.5" />
              <BarChart2 className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Facebook & LinkedIn: Text above media + link preview card + engagement bar
  const isLinkedIn = platform === 'linkedin';
  return (
    <div className="rounded-2xl border border-[rgba(255,255,255,0.10)] bg-[#090E1C] overflow-hidden">
      <div className="p-3.5 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#0A1124] border border-[rgba(255,255,255,0.14)] p-1.5 shrink-0">
            <img
              src="/assets/logo/Mot7km_Logo.png"
              alt="Mot7km"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-xs font-bold text-[#F8FAFC]">Mot7km</p>
            <p className="text-[10px] text-[#94A3B8] flex items-center gap-1">
              <span>
                {isLinkedIn ? 'Restaurant Tech · 1h' : `${handle} · Just now`}
              </span>
              <Globe className="h-2.5 w-2.5" />
            </p>
          </div>
        </div>

        <p dir={dir} className="text-xs text-[#E2E8F0] whitespace-pre-line leading-relaxed">
          {text}
        </p>
        {hashtags && <p className="text-[11px] text-[#7DD3FC]">{hashtags}</p>}
      </div>

      {mediaUrl && renderMedia('aspect-video w-full')}

      {ctaUrl && (
        <div className="flex items-center justify-between gap-2 bg-[#0E1730] px-3.5 py-2 border-t border-[rgba(255,255,255,0.06)]">
          <div className="min-w-0">
            <p className="text-[10px] font-mono text-[#94A3B8] truncate">{ctaDomain}</p>
            <p className="text-[11px] font-semibold text-[#F8FAFC] truncate">
              Mot7km — Digital Menu & Restaurant OS
            </p>
          </div>
          <span className="rounded-lg bg-[rgba(255,255,255,0.08)] px-2.5 py-1 text-[10px] font-semibold text-[#F8FAFC] shrink-0">
            {isAr ? 'اكتشف الآن' : 'Learn More'}
          </span>
        </div>
      )}

      <div className="flex items-center justify-around py-2.5 border-t border-[rgba(255,255,255,0.06)] text-[11px] text-[#94A3B8]">
        <span className="inline-flex items-center gap-1">
          <ThumbsUp className="h-3.5 w-3.5" />
          <span>{isAr ? 'إعجاب' : 'Like'}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageCircle className="h-3.5 w-3.5" />
          <span>{isAr ? 'تعليق' : 'Comment'}</span>
        </span>
        {isLinkedIn && (
          <span className="inline-flex items-center gap-1">
            <Repeat2 className="h-3.5 w-3.5" />
            <span>{isAr ? 'إعادة نشر' : 'Repost'}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <Share2 className="h-3.5 w-3.5" />
          <span>{isAr ? 'مشاركة' : 'Share'}</span>
        </span>
      </div>
    </div>
  );
};

export default SocialMediaPage;
