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
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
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
    <div className="space-y-5">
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
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'open' ? 'all' : 'open')}
          className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
            statusFilter === 'open'
              ? 'border-[#38BDF8]/55 bg-[#0B152D]'
              : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'التذاكر المفتوحة' : 'Open Tickets'}</span>
            <Headphones className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {openCount}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC]">
              {isAr ? 'بانتظار الرد' : 'Awaiting'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setTypeFilter(typeFilter === 'content_report' ? 'all' : 'content_report')
          }
          className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
            typeFilter === 'content_report'
              ? 'border-[#F43F5E]/55 bg-[#0B152D]'
              : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'بلاغات المحتوى' : 'Content Reports'}</span>
            <ShieldAlert
              className={`h-4 w-4 ${moderationCount > 0 ? 'text-[#FDA4AF]' : 'text-[#5EEAD4]'}`}
            />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {moderationCount}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                moderationCount > 0
                  ? 'bg-[#F43F5E]/15 text-[#FDA4AF]'
                  : 'bg-[#14B8A6]/15 text-[#5EEAD4]'
              }`}
            >
              {isAr ? 'مراجعة' : 'Moderation'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'escalated' ? 'all' : 'escalated')}
          className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
            statusFilter === 'escalated'
              ? 'border-[#FBBF24]/55 bg-[#0B152D]'
              : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'تذاكر مصعّدة' : 'Escalated'}</span>
            <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {escalatedCount}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBBF24]/15 text-[#FBBF24]">
              {isAr ? 'تدخل تقني' : 'Engineering'}
            </span>
          </div>
        </button>

        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'الإشعارات المرسلة' : 'Push Broadcasts'}</span>
            <Bell className="h-4 w-4 text-[#5EEAD4]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {broadcasts.length}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4]">
              FCM
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Support & Moderation Queue (7 cols) */}
        <div className="xl:col-span-7 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'صندوق التذاكر وبلاغات المحتوى' : 'Tickets & Moderation Queue'}
              </h2>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">
                ({filteredTickets.length}/{tickets.length})
              </span>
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
                className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-8 pe-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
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

          {/* Dense Divided Ticket Rows */}
          {filteredTickets.length === 0 ? (
            <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#050914]/60 p-8 text-center space-y-2">
              <CheckCircle2 className="h-7 w-7 text-[#34D399] mx-auto opacity-80" />
              <p className="text-xs font-semibold text-[#F8FAFC]">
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
            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {filteredTickets.map((t) => {
                const isReport = t.type === 'content_report';
                const statusBadgeCls =
                  t.status === 'resolved'
                    ? 'bg-[#34D399]/15 text-[#34D399]'
                    : t.status === 'escalated'
                      ? 'bg-[#FBBF24]/15 text-[#FBBF24]'
                      : 'bg-[#38BDF8]/15 text-[#7DD3FC]';

                const waText = encodeURIComponent(
                  isAr
                    ? `أهلاً بك من دعم متحكم (Mot7km) بخصوص: "${t.subject}"`
                    : `Hello from Mot7km Support regarding: "${t.subject}"`
                );

                return (
                  <div
                    key={t.id}
                    className="py-3 first:pt-1 last:pb-1 space-y-2 hover:bg-[rgba(255,255,255,0.02)] px-2 -mx-2 rounded-lg transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            isReport && t.status !== 'resolved'
                              ? 'bg-[#F43F5E]'
                              : t.status === 'resolved'
                                ? 'bg-[#34D399]'
                                : 'bg-[#38BDF8]'
                          }`}
                        />
                        <Link
                          to={`/tenants/${t.tenantId}`}
                          className="text-xs font-bold text-[#7DD3FC] hover:underline inline-flex items-center gap-1 truncate"
                        >
                          <span>{t.businessName}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </Link>
                        <span className="text-[11px] text-[#64748B] inline-flex items-center gap-1 shrink-0 tabular-nums">
                          <Clock className="h-3 w-3" />
                          {formatTimeAgo(t.createdAt, isAr)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            isReport
                              ? 'bg-[#F43F5E]/15 text-[#FDA4AF]'
                              : 'bg-[rgba(255,255,255,0.06)] text-[#CBD5E1]'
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
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${statusBadgeCls}`}
                        >
                          {t.status}
                        </span>
                      </div>
                    </div>

                    <div className="ps-4 space-y-0.5">
                      <p className="text-xs font-semibold text-[#F8FAFC]">{t.subject}</p>
                      <p className="text-[11px] text-[#94A3B8] leading-relaxed">{t.message}</p>
                    </div>

                    {/* Practical Actions Row */}
                    <div className="ps-4 flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={`https://wa.me/${t.ownerPhone}?text=${waText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#34D399]"
                        >
                          <MessageCircle className="h-3 w-3" />
                          <span>{isAr ? 'رد واتساب' : 'WhatsApp'}</span>
                          <LtrNumber variant="mono" className="text-[10px] opacity-80">
                            {t.ownerPhone}
                          </LtrNumber>
                        </a>

                        {t.type === 'help_support' && (
                          <Link
                            to="/ai-imports"
                            className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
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
                              className="inline-flex items-center gap-1 rounded-lg border border-[#FBBF24]/35 bg-[#FBBF24]/10 px-2.5 py-1 text-[11px] font-semibold text-[#FBBF24] hover:bg-[#FBBF24]/20 transition-colors cursor-pointer"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              <span>{isAr ? 'تصعيد' : 'Escalate'}</span>
                            </button>
                          )}

                          {t.status !== 'resolved' ? (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(t.id, 'resolved')}
                              className="btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              <span>{isAr ? 'تم الحل' : 'Resolve'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(t.id, 'open')}
                              className="btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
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
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
              <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#38BDF8]" />
                <span>{isAr ? 'إرسال إشعار FCM مستهدف' : 'Targeted FCM Broadcast'}</span>
              </h2>
              {estimatedReach !== null && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#7DD3FC] tabular-nums">
                  <Users className="h-3 w-3" />
                  <LtrNumber variant="mono">~{estimatedReach}</LtrNumber>
                </span>
              )}
            </div>

            {/* Quick Templates */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[#94A3B8]">
                {isAr ? 'قوالب جاهزة بضغطة واحدة:' : 'Quick message templates:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {BROADCAST_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="rounded-lg border border-[rgba(255,255,255,0.10)] bg-[#050914] hover:border-[#38BDF8]/45 px-2.5 py-1 text-[11px] font-semibold text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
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
                  <LtrNumber variant="mono" className="tabular-nums">
                    {title.length}/65
                  </LtrNumber>
                </div>
                <input
                  type="text"
                  maxLength={65}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isAr ? 'عنوان الإشعار...' : 'Notification title...'}
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                  <span>{isAr ? 'نص الإشعار' : 'Notification Body'}</span>
                  <LtrNumber variant="mono" className="tabular-nums">
                    {body.length}/180
                  </LtrNumber>
                </div>
                <textarea
                  rows={3}
                  maxLength={180}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={isAr ? 'نص الإشعار...' : 'Notification message...'}
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>

              {/* Realistic Mobile Push Notification Preview */}
              <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3 space-y-1.5">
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
                  <p className="text-xs font-semibold text-[#F8FAFC]">
                    {title || (isAr ? 'عنوان الإشعار يظهر هنا' : 'Notification title preview')}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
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
                className="btn-primary min-h-[38px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-bold disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isAr ? 'إرسال الإشعار الآن' : 'Send Broadcast'}</span>
              </button>
            </div>
          </div>

          {/* Broadcast History */}
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'سجل الإشعارات المرسلة' : 'Broadcast History'}
              </h3>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">{broadcasts.length}</span>
            </div>
            {broadcasts.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4 text-center">
                {isAr ? 'لم يتم إرسال إشعارات بعد.' : 'No broadcasts sent yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                {broadcasts.map((b) => (
                  <div key={b.id} className="py-2.5 first:pt-1 last:pb-1 space-y-1 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[#F8FAFC]">{b.title}</p>
                      <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#7DD3FC] text-[10px] font-semibold shrink-0 tabular-nums">
                        {isAr
                          ? SEGMENT_LABELS[b.targetSegment].ar
                          : SEGMENT_LABELS[b.targetSegment].en}{' '}
                        (<LtrNumber variant="mono">{b.recipientsCount}</LtrNumber>)
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94A3B8] line-clamp-2">{b.body}</p>
                    <div className="flex items-center justify-between text-[10px] text-[#64748B] tabular-nums">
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
