import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, Headphones, Send } from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchSupportDataThunk,
  sendBroadcastThunk,
  updateTicketStatusThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { BroadcastHistoryItem } from '../../../src/types/superAdmin';

const SupportPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const dispatch = useAppDispatch();

  const tickets = useAppSelector((state) => state.superAdmin.tickets);
  const broadcasts = useAppSelector((state) => state.superAdmin.broadcasts);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [segment, setSegment] = useState<BroadcastHistoryItem['targetSegment']>('expired_trial');

  useEffect(() => {
    void dispatch(fetchSupportDataThunk());
  }, [dispatch]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'الدعم الفني، الرقابة، والإعلانات' : 'Support, Moderation & Broadcasts'}
        subtitle={
          isAr
            ? 'تذاكر الدعم، بلاغات المحتوى المخالف، وإرسال إشعارات FCM المستهدفة'
            : 'Help tickets, content moderation reports, and targeted FCM push broadcasts'
        }
        icon={Headphones}
        iconVariant="cyan"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Support & Moderation Queue */}
        <div className="surface-card rounded-[20px] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#F8FAFC]">
            {isAr ? 'التذاكر وبلاغات المحتوى' : 'Tickets & Content Reports'}
          </h2>
          <div className="space-y-2.5">
            {tickets.map((t) => (
              <div key={t.id} className="glass-obsidian-recessed p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/tenants/${t.tenantId}`}
                    className="text-xs font-bold text-[#7DD3FC] hover:underline"
                  >
                    {t.businessName}
                  </Link>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                      t.type === 'content_report'
                        ? 'bg-[#F43F5E]/14 border-[#F43F5E]/30 text-[#FDA4AF]'
                        : 'bg-[#38BDF8]/14 border-[#38BDF8]/30 text-[#7DD3FC]'
                    }`}
                  >
                    {t.type === 'content_report' ? 'Moderation' : 'Support'} · {t.status}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#F8FAFC]">{t.subject}</p>
                <p className="text-xs text-[#CBD5E1]">{t.message}</p>
                {t.status === 'open' && can('manage_support') && (
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(updateTicketStatusThunk({ id: t.id, status: 'resolved' }));
                      showToast(isAr ? 'تم إغلاق التذكرة' : 'Ticket resolved', 'success');
                    }}
                    className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{isAr ? 'تم الحل' : 'Mark Resolved'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* FCM Broadcast Composer with Live Preview */}
        <div className="surface-card rounded-[20px] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#38BDF8]" />
            <span>{isAr ? 'إرسال إشعار FCM مستهدف' : 'Targeted FCM Push Broadcast'}</span>
          </h2>

          <div className="space-y-3 text-xs">
            <Select
              value={segment}
              onChange={(val) => setSegment(val as BroadcastHistoryItem['targetSegment'])}
              options={[
                { value: 'expired_trial', label: isAr ? 'المنتهية تجربتهم (Expired Trial)' : 'Expired Trials' },
                { value: 'free', label: isAr ? 'باقة Free فقط' : 'Free Plan Only' },
                { value: 'starter', label: isAr ? 'باقة Starter' : 'Starter Plan' },
                { value: 'pro_brand', label: isAr ? 'باقة Pro Brand' : 'Pro Brand Plan' },
                { value: 'all', label: isAr ? 'جميع المطاعم' : 'All Tenants' },
              ]}
            />

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isAr ? 'عنوان الإشعار...' : 'Notification title...'}
              className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
            />
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={isAr ? 'نص الإشعار...' : 'Notification message...'}
              className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
            />

            {/* Live Preview */}
            <div className="glass-obsidian-recessed border-[#38BDF8]/25 p-3.5">
              <span className="text-[10px] font-bold eyebrow-latin text-[#7DD3FC]">
                {isAr ? 'معاينة حية للإشعار' : 'Live Push Preview'}
              </span>
              <p className="text-xs font-bold text-[#F8FAFC] mt-1">
                {title || (isAr ? 'عنوان الإشعار يظهر هنا' : 'Notification title preview')}
              </p>
              <p className="text-xs text-[#CBD5E1] mt-0.5">
                {body || (isAr ? 'نص الرسالة للتاجر يظهر هنا...' : 'Message body preview...')}
              </p>
            </div>

            <button
              type="button"
              disabled={!can('manage_support') || !title.trim() || !body.trim()}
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
                showToast(isAr ? 'تم إرسال الإشعار للشريحة المحددة' : 'Broadcast sent', 'success');
              }}
              className="btn-primary min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{isAr ? 'إرسال الإشعار الآن' : 'Send Broadcast'}</span>
            </button>
          </div>

          <div className="pt-3 border-t border-[rgba(255,255,255,0.08)] space-y-2">
            <h3 className="text-xs font-bold text-[#94A3B8]">
              {isAr ? 'سجل الإرسال' : 'Recent Broadcasts'}
            </h3>
            {broadcasts.map((b) => (
              <div key={b.id} className="glass-obsidian-recessed text-xs p-2.5 flex justify-between gap-2">
                <span className="font-semibold text-[#F8FAFC] truncate">{b.title}</span>
                <span className="text-[#94A3B8] shrink-0 ms-2">
                  {b.targetSegment} (<LtrNumber variant="mono">{b.recipientsCount}</LtrNumber>)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
