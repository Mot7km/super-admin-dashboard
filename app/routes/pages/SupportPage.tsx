import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  Headphones,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchOverviewData,
  fetchSupportDataThunk,
  sendBroadcastThunk,
  updateTicketStatusThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import { SpotlightCard } from '../../../src/components/ui/SpotlightCard';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { BroadcastHistoryItem, SupportTicketItem } from '../../../src/types/superAdmin';

type TicketStatusFilter = 'all' | SupportTicketItem['status'];
type TicketTypeFilter = 'all' | SupportTicketItem['type'];

interface BroadcastPreset {
  id: string;
  labelEn: string;
  labelAr: string;
  segment: BroadcastHistoryItem['targetSegment'];
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
}

const BROADCAST_PRESETS: BroadcastPreset[] = [
  {
    id: 'founding30',
    labelEn: 'Founding 30 Offer',
    labelAr: 'عرض Founding 30',
    segment: 'free',
    titleEn: 'Founding Member 30% Off — Limited Spots',
    titleAr: 'خصم المؤسسين 30% — أماكن محدودة',
    bodyEn: 'Upgrade to Pro Brand today with code FOUNDING30 and lock in 30% off.',
    bodyAr: 'رقّي لباقة Pro Brand الآن بكود FOUNDING30 واحصل على خصم 30%.',
  },
  {
    id: 'trial_expiring',
    labelEn: 'Trial Ending Reminder',
    labelAr: 'تذكير انتهاء التجربة',
    segment: 'expired_trial',
    titleEn: 'Keep your digital menu live',
    titleAr: 'حافظ على منيو مطعمك شغالاً',
    bodyEn: 'Your trial ended — activate Starter or Pro via InstaPay in 15–30 mins.',
    bodyAr: 'انتهت فترتك التجريبية — فعّل باقتك عبر InstaPay خلال 15–30 دقيقة.',
  },
  {
    id: 'ai_tip',
    labelEn: 'AI Menu Importer',
    labelAr: 'استيراد المنيو بالـ AI',
    segment: 'all',
    titleEn: 'Upload your paper menu in 60 seconds',
    titleAr: 'ارفع منيو مطعمك الورقي في 60 ثانية',
    bodyEn: 'Snap a photo of your menu and let Mot7km AI extract items & prices automatically.',
    bodyAr: 'صوّر المنيو وسيقوم ذكاء متحكم باستخراج الأصناف والأسعار تلقائياً.',
  },
];

const SEGMENT_LABELS: Record<BroadcastHistoryItem['targetSegment'], { en: string; ar: string }> = {
  expired_trial: { en: 'Expired Trials', ar: 'المنتهية تجربتهم' },
  free: { en: 'Free Plan', ar: 'باقة Free' },
  starter: { en: 'Starter Plan', ar: 'باقة Starter' },
  pro_brand: { en: 'Pro Brand', ar: 'باقة Pro Brand' },
  all: { en: 'All Tenants', ar: 'كل المطاعم' },
};

function formatTimeAgo(iso: string, isAr: boolean): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return isAr ? `منذ ${mins} د` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return isAr ? `منذ ${hrs} س` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return isAr ? `منذ ${days} ي` : `${days}d ago`;
}

const SupportPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const dispatch = useAppDispatch();

  const tickets = useAppSelector((state) => state.superAdmin.tickets);
  const broadcasts = useAppSelector((state) => state.superAdmin.broadcasts);
  const overview = useAppSelector((state) => state.superAdmin.overview);
  const canManage = can('manage_support');

  const [statusFilter, setStatusFilter] = useState<TicketStatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TicketTypeFilter>('all');
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [segment, setSegment] = useState<BroadcastHistoryItem['targetSegment']>('expired_trial');

  useEffect(() => {
    void dispatch(fetchSupportDataThunk());
    if (!overview) {
      void dispatch(fetchOverviewData());
    }
  }, [dispatch, overview]);

  const openCount = useMemo(() => tickets.filter((t) => t.status === 'open').length, [tickets]);
  const escalatedCount = useMemo(
    () => tickets.filter((t) => t.status === 'escalated').length,
    [tickets]
  );
  const moderationCount = useMemo(
    () => tickets.filter((t) => t.type === 'content_report' && t.status !== 'resolved').length,
    [tickets]
  );

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (!q) return true;
      return (
        t.businessName.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.message.toLowerCase().includes(q) ||
        t.ownerPhone.includes(q)
      );
    });
  }, [tickets, statusFilter, typeFilter, search]);

  const estimatedReach = useMemo(() => {
    const b = overview?.tenantsBreakdown;
    if (!b) return null;
    if (segment === 'free') return b.free;
    if (segment === 'starter') return b.starter;
    if (segment === 'pro_brand') return b.proBrand;
    if (segment === 'expired_trial') return b.expired;
    return b.free + b.trialing + b.starter + b.proBrand + b.expired;
  }, [overview, segment]);

  const handleStatusChange = async (id: string, status: SupportTicketItem['status']) => {
    await dispatch(updateTicketStatusThunk({ id, status }));
    const msg =
      status === 'resolved'
        ? isAr
          ? 'تم إغلاق التذكرة'
          : 'Ticket marked resolved'
        : status === 'escalated'
          ? isAr
            ? 'تم تصعيد التذكرة'
            : 'Ticket escalated'
          : isAr
            ? 'تم إعادة فتح التذكرة'
            : 'Ticket reopened';
    showToast(msg, status === 'escalated' ? 'info' : 'success');
  };

  const applyPreset = (preset: BroadcastPreset) => {
    setSegment(preset.segment);
    setTitle(isAr ? preset.titleAr : preset.titleEn);
    setBody(isAr ? preset.bodyAr : preset.bodyEn);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'الدعم الفني والإشعارات' : 'Support & Broadcast'}
        subtitle={
          isAr
            ? 'حل تذاكر المطاعم وبلاغات المحتوى، وأرسل إشعارات جماعية داخل التطبيق.'
            : 'Resolve restaurant support tickets, review content reports, and send app push broadcasts.'
        }
        icon={Headphones}
        iconVariant="cyan"
        badges={[
          {
            text: `${openCount} ${isAr ? 'مفتوحة' : 'open'}`,
            variant: openCount > 0 ? 'warning' : 'success',
            isLive: openCount > 0,
          },
          ...(moderationCount > 0
            ? [
                {
                  text: `${moderationCount} ${isAr ? 'بلاغ محتوى' : 'moderation'}`,
                  variant: 'destructive' as const,
                },
              ]
            : []),
        ]}
      />

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <TelemetryKpiCard
          title={isAr ? 'التذاكر المفتوحة' : 'Open Tickets'}
          value={openCount}
          subValue={isAr ? 'بانتظار الرد أو الحل' : 'Awaiting response'}
          icon={Headphones}
          variant="cyan"
          isActive={statusFilter === 'open'}
          onClick={() => setStatusFilter(statusFilter === 'open' ? 'all' : 'open')}
        />
        <TelemetryKpiCard
          title={isAr ? 'بلاغات المحتوى' : 'Content Reports'}
          value={moderationCount}
          subValue={isAr ? 'مراجعة منيوهات مخالفة' : 'Moderation queue'}
          icon={ShieldAlert}
          variant={moderationCount > 0 ? 'destructive' : 'success'}
          isActive={typeFilter === 'content_report'}
          onClick={() =>
            setTypeFilter(typeFilter === 'content_report' ? 'all' : 'content_report')
          }
        />
        <TelemetryKpiCard
          title={isAr ? 'تذاكر مصعّدة' : 'Escalated'}
          value={escalatedCount}
          subValue={isAr ? 'تحتاج تدخل تقني' : 'Needs engineering review'}
          icon={AlertTriangle}
          variant={escalatedCount > 0 ? 'warning' : 'primary'}
          isActive={statusFilter === 'escalated'}
          onClick={() => setStatusFilter(statusFilter === 'escalated' ? 'all' : 'escalated')}
        />
        <TelemetryKpiCard
          title={isAr ? 'الإشعارات المرسلة' : 'Push Broadcasts'}
          value={broadcasts.length}
          subValue={isAr ? 'حملات FCM مسجلة' : 'Recorded FCM campaigns'}
          icon={Bell}
          variant="success"
        />
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Support & Moderation Queue (7 cols) */}
        <div className="xl:col-span-7 surface-card rounded-[20px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'صندوق التذاكر وبلاغات المحتوى' : 'Tickets & Moderation Queue'}
              </h2>
              <p className="text-[11px] text-[#94A3B8]">
                {isAr
                  ? `عرض ${filteredTickets.length} من أصل ${tickets.length} تذكرة`
                  : `Showing ${filteredTickets.length} of ${tickets.length} tickets`}
              </p>
            </div>
            <SegmentedControl<TicketStatusFilter>
              selectedValue={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: isAr ? 'الكل' : 'All' },
                { value: 'open', label: isAr ? 'مفتوحة' : 'Open' },
                { value: 'escalated', label: isAr ? 'مصعّدة' : 'Escalated' },
                { value: 'resolved', label: isAr ? 'مغلقة' : 'Resolved' },
              ]}
            />
          </div>

          {/* Search & Type Filter */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-3.5 w-3.5 text-[#64748B] absolute top-1/2 -translate-y-1/2 inset-s-3 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isAr
                    ? 'بحث باسم المطعم، الموضوع، أو الموبايل...'
                    : 'Search restaurant, subject, or phone...'
                }
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] ps-9 pe-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
            </div>
            <div className="w-44">
              <Select
                value={typeFilter}
                onChange={(v) => setTypeFilter(v as TicketTypeFilter)}
                options={[
                  { value: 'all', label: isAr ? 'كل الأنواع' : 'All Types' },
                  { value: 'help_support', label: isAr ? 'دعم فني' : 'Help & Support' },
                  { value: 'content_report', label: isAr ? 'بلاغ محتوى' : 'Content Report' },
                ]}
              />
            </div>
          </div>

          {/* Ticket Cards */}
          {filteredTickets.length === 0 ? (
            <div className="glass-obsidian-recessed rounded-2xl p-8 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-[#34D399] mx-auto opacity-80" />
              <p className="text-xs font-bold text-[#F8FAFC]">
                {isAr ? 'لا توجد تذاكر مطابقة للفلتر الحالي' : 'No tickets match the current filter'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setTypeFilter('all');
                  setSearch('');
                }}
                className="text-[11px] font-semibold text-[#38BDF8] hover:underline cursor-pointer"
              >
                {isAr ? 'إعادة ضبط الفلاتر' : 'Reset filters'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((t) => {
                const isReport = t.type === 'content_report';
                const statusBadgeCls =
                  t.status === 'resolved'
                    ? 'bg-[#34D399]/14 border-[#34D399]/30 text-[#34D399]'
                    : t.status === 'escalated'
                      ? 'bg-[#FBBF24]/14 border-[#FBBF24]/30 text-[#FBBF24]'
                      : 'bg-[#38BDF8]/14 border-[#38BDF8]/30 text-[#7DD3FC]';

                const waText = encodeURIComponent(
                  isAr
                    ? `أهلاً بك من دعم متحكم (Mot7km) بخصوص: "${t.subject}"`
                    : `Hello from Mot7km Support regarding: "${t.subject}"`
                );

                return (
                  <div
                    key={t.id}
                    className={`glass-obsidian-recessed rounded-2xl p-4 space-y-3 border transition-colors ${
                      isReport && t.status !== 'resolved'
                        ? 'border-[#F43F5E]/35'
                        : 'border-[rgba(255,255,255,0.08)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Link
                          to={`/tenants/${t.tenantId}`}
                          className="text-xs font-extrabold text-[#7DD3FC] hover:underline inline-flex items-center gap-1 truncate"
                        >
                          <span>{t.businessName}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </Link>
                        <span className="text-[11px] text-[#64748B] flex items-center gap-1 shrink-0">
                          <Clock className="h-3 w-3" />
                          {formatTimeAgo(t.createdAt, isAr)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            isReport
                              ? 'bg-[#F43F5E]/14 border-[#F43F5E]/30 text-[#FDA4AF]'
                              : 'bg-[rgba(255,255,255,0.06)] border-[rgba(255,255,255,0.12)] text-[#CBD5E1]'
                          }`}
                        >
                          {isReport
                            ? isAr
                              ? 'بلاغ محتوى'
                              : 'Moderation'
                            : isAr
                              ? 'دعم فني'
                              : 'Support'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase ${statusBadgeCls}`}
                        >
                          {t.status}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[#F8FAFC]">{t.subject}</p>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">{t.message}</p>
                    </div>

                    {/* Practical Actions Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[rgba(255,255,255,0.06)]">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://wa.me/${t.ownerPhone}?text=${waText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-[#34D399]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>{isAr ? 'رد واتساب' : 'WhatsApp'}</span>
                          <LtrNumber variant="mono" className="text-[10px] opacity-80">
                            {t.ownerPhone}
                          </LtrNumber>
                        </a>

                        {t.type === 'help_support' && (
                          <Link
                            to="/ai-imports"
                            className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
                          >
                            <Sparkles className="h-3 w-3 text-[#38BDF8]" />
                            <span>{isAr ? 'مراقب الـ AI' : 'AI Importer'}</span>
                          </Link>
                        )}
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-1.5">
                          {t.status !== 'escalated' && t.status !== 'resolved' && (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(t.id, 'escalated')}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#FBBF24]/35 bg-[#FBBF24]/12 px-2.5 py-1.5 text-[11px] font-bold text-[#FBBF24] hover:bg-[#FBBF24]/20 transition-colors cursor-pointer"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              <span>{isAr ? 'تصعيد' : 'Escalate'}</span>
                            </button>
                          )}

                          {t.status !== 'resolved' ? (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(t.id, 'resolved')}
                              className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span>{isAr ? 'تم الحل' : 'Resolve'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(t.id, 'open')}
                              className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>{isAr ? 'إعادة فتح' : 'Reopen'}</span>
                            </button>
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

        {/* Right: FCM Broadcast Composer & History (5 cols) */}
        <div className="xl:col-span-5 space-y-4">
          <SpotlightCard variant="sky">
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#38BDF8]" />
                  <span>{isAr ? 'إرسال إشعار FCM مستهدف' : 'Targeted FCM Broadcast'}</span>
                </h2>
                {estimatedReach !== null && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#38BDF8]/12 border border-[#38BDF8]/30 px-2 py-0.5 text-[11px] font-bold text-[#7DD3FC]">
                    <Users className="h-3 w-3" />
                    <LtrNumber variant="mono">~{estimatedReach}</LtrNumber>
                  </span>
                )}
              </div>

              {/* Quick Templates */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#94A3B8]">
                  {isAr ? 'قوالب جاهزة بضغطة واحدة:' : 'Quick message templates:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {BROADCAST_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.04)] hover:bg-[#38BDF8]/14 hover:border-[#38BDF8]/35 px-2.5 py-1 text-[11px] font-semibold text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                    >
                      {isAr ? preset.labelAr : preset.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] text-[#94A3B8] block">
                    {isAr ? 'الشريحة المستهدفة' : 'Target Segment'}
                  </label>
                  <Select
                    value={segment}
                    onChange={(val) => setSegment(val as BroadcastHistoryItem['targetSegment'])}
                    options={[
                      {
                        value: 'expired_trial',
                        label: isAr ? 'المنتهية تجربتهم (Expired Trial)' : 'Expired Trials',
                      },
                      { value: 'free', label: isAr ? 'باقة Free فقط' : 'Free Plan Only' },
                      { value: 'starter', label: isAr ? 'باقة Starter' : 'Starter Plan' },
                      { value: 'pro_brand', label: isAr ? 'باقة Pro Brand' : 'Pro Brand Plan' },
                      { value: 'all', label: isAr ? 'جميع المطاعم' : 'All Tenants' },
                    ]}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                    <span>{isAr ? 'عنوان الإشعار' : 'Notification Title'}</span>
                    <LtrNumber variant="mono">{title.length}/65</LtrNumber>
                  </div>
                  <input
                    type="text"
                    maxLength={65}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={isAr ? 'عنوان الإشعار...' : 'Notification title...'}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                    <span>{isAr ? 'نص الإشعار' : 'Notification Body'}</span>
                    <LtrNumber variant="mono">{body.length}/180</LtrNumber>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={180}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder={isAr ? 'نص الإشعار...' : 'Notification message...'}
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                  />
                </div>

                {/* Realistic Mobile Push Notification Preview */}
                <div className="rounded-2xl border border-[#38BDF8]/25 bg-[#060B18] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[10px] text-[#94A3B8]">
                    <div className="flex items-center gap-1.5">
                      <span className="h-4 w-4 rounded bg-[#106BA3] flex items-center justify-center text-[9px] font-black text-white">
                        M
                      </span>
                      <span className="font-bold text-[#CBD5E1]">Mot7km</span>
                      <span>·</span>
                      <span>{isAr ? 'الآن' : 'now'}</span>
                    </div>
                    <span className="text-[#7DD3FC] font-semibold">
                      {isAr ? SEGMENT_LABELS[segment].ar : SEGMENT_LABELS[segment].en}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#F8FAFC]">
                      {title || (isAr ? 'عنوان الإشعار يظهر هنا' : 'Notification title preview')}
                    </p>
                    <p className="text-xs text-[#CBD5E1] mt-0.5 leading-snug">
                      {body || (isAr ? 'نص الرسالة للتاجر يظهر هنا...' : 'Message body preview...')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canManage || !title.trim() || !body.trim()}
                  onClick={async () => {
                    await dispatch(
                      sendBroadcastThunk({
                        title: title.trim(),
                        body: body.trim(),
                        targetSegment: segment,
                      })
                    );
                    setTitle('');
                    setBody('');
                    showToast(
                      isAr ? 'تم إرسال الإشعار للشريحة المحددة' : 'Broadcast sent',
                      'success'
                    );
                  }}
                  className="btn-primary min-h-[42px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-bold disabled:opacity-45 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إرسال الإشعار الآن' : 'Send Broadcast'}</span>
                </button>
              </div>
            </div>
          </SpotlightCard>

          {/* Broadcast History */}
          <div className="surface-card rounded-[20px] p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#F8FAFC]">
              {isAr ? 'سجل الإشعارات المرسلة' : 'Broadcast History'}
            </h3>
            {broadcasts.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                {isAr ? 'لم يتم إرسال إشعارات بعد.' : 'No broadcasts sent yet.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {broadcasts.map((b) => (
                  <div
                    key={b.id}
                    className="glass-obsidian-recessed rounded-xl p-3 space-y-1.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-[#F8FAFC]">{b.title}</p>
                      <span className="px-2 py-0.5 rounded-md bg-[#38BDF8]/12 border border-[#38BDF8]/25 text-[#7DD3FC] text-[10px] font-bold shrink-0">
                        {isAr
                          ? SEGMENT_LABELS[b.targetSegment].ar
                          : SEGMENT_LABELS[b.targetSegment].en}{' '}
                        (<LtrNumber variant="mono">{b.recipientsCount}</LtrNumber>)
                      </span>
                    </div>
                    <p className="text-[11px] text-[#CBD5E1] line-clamp-2">{b.body}</p>
                    <div className="flex items-center justify-between text-[10px] text-[#64748B]">
                      <span>{b.sentBy}</span>
                      <span>{formatTimeAgo(b.sentAt, isAr)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
