import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, Headphones, Send } from 'lucide-react';
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { superAdminApi } from '../../../src/api/superAdminApi';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/Toast';
import Select from '../../../src/components/ui/Select';
import type { BroadcastHistoryItem, SupportTicketItem } from '../../../src/types/superAdmin';

const SupportPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();

  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [broadcasts, setBroadcasts] = useState<BroadcastHistoryItem[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [segment, setSegment] = useState<BroadcastHistoryItem['targetSegment']>('expired_trial');

  const load = async () => {
    const [t, b] = await Promise.all([
      superAdminApi.getSupportTickets(),
      superAdminApi.getBroadcasts(),
    ]);
    setTickets(t);
    setBroadcasts(b);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      superAdminApi.getSupportTickets(),
      superAdminApi.getBroadcasts(),
    ]).then(([t, b]) => {
      if (!active) return;
      setTickets(t);
      setBroadcasts(b);
    });
    return () => {
      active = false;
    };
  }, []);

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
        <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
          <h2 className="text-sm font-bold">
            {isAr ? 'التذاكر وبلاغات المحتوى' : 'Tickets & Content Reports'}
          </h2>
          <div className="space-y-2.5">
            {tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Link to={`/tenants/${t.tenantId}`} className="text-xs font-bold text-primary hover:underline">
                    {t.businessName}
                  </Link>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.type === 'content_report'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    {t.type === 'content_report' ? 'Moderation' : 'Support'} · {t.status}
                  </span>
                </div>
                <p className="text-xs font-semibold text-foreground">{t.subject}</p>
                <p className="text-xs text-muted-foreground">{t.message}</p>
                {t.status === 'open' && can('manage_support') && (
                  <button
                    type="button"
                    onClick={async () => {
                      await superAdminApi.updateTicketStatus(t.id, 'resolved');
                      showToast(isAr ? 'تم إغلاق التذكرة' : 'Ticket resolved', 'success');
                      await load();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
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
        <div className="rounded-2xl border border-border bg-surface p-4 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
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
              className="w-full rounded-xl border border-border bg-background px-3 py-2"
            />
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={isAr ? 'نص الإشعار...' : 'Notification message...'}
              className="w-full rounded-xl border border-border bg-background px-3 py-2"
            />

            {/* Live Preview */}
            <div className="rounded-xl border border-border bg-surface-subtle/60 p-3">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">
                {isAr ? 'معاينة حية للإشعار' : 'Live Push Preview'}
              </span>
              <p className="text-xs font-bold text-foreground mt-1">
                {title || (isAr ? 'عنوان الإشعار يظهر هنا' : 'Notification title preview')}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {body || (isAr ? 'نص الرسالة للتاجر يظهر هنا...' : 'Message body preview...')}
              </p>
            </div>

            <button
              type="button"
              disabled={!can('manage_support') || !title.trim() || !body.trim()}
              onClick={async () => {
                await superAdminApi.sendBroadcast({
                  title: title.trim(),
                  body: body.trim(),
                  targetSegment: segment,
                });
                setTitle('');
                setBody('');
                showToast(isAr ? 'تم إرسال الإشعار للشريحة المحددة' : 'Broadcast sent', 'success');
                await load();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-4 py-2 font-bold disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{isAr ? 'إرسال الإشعار الآن' : 'Send Broadcast'}</span>
            </button>
          </div>

          <div className="pt-3 border-t border-border space-y-2">
            <h3 className="text-xs font-bold text-muted-foreground">
              {isAr ? 'سجل الإرسال' : 'Recent Broadcasts'}
            </h3>
            {broadcasts.map((b) => (
              <div key={b.id} className="text-xs p-2.5 rounded-xl bg-surface-subtle/50 flex justify-between">
                <span className="font-semibold truncate">{b.title}</span>
                <span className="text-muted-foreground shrink-0 ms-2">
                  {b.targetSegment} ({b.recipientsCount})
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
