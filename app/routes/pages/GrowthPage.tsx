import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, TrendingUp } from 'lucide-react';
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { superAdminApi } from '../../../src/api/superAdminApi';
import { useToast } from '../../../src/components/common/Toast';
import type { GrowthFunnelData, ReferralLeaderItem } from '../../../src/types/superAdmin';

const GrowthPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();

  const [funnel, setFunnel] = useState<GrowthFunnelData | null>(null);
  const [leaders, setLeaders] = useState<ReferralLeaderItem[]>([]);

  const load = async () => {
    const [f, l] = await Promise.all([
      superAdminApi.getGrowthFunnel(),
      superAdminApi.getReferralLeaders(),
    ]);
    setFunnel(f);
    setLeaders(l);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      superAdminApi.getGrowthFunnel(),
      superAdminApi.getReferralLeaders(),
    ]).then(([f, l]) => {
      if (!active) return;
      setFunnel(f);
      setLeaders(l);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!funnel) return null;

  const steps = [
    { labelEn: 'Signed Up', labelAr: 'سجّل', value: funnel.signedUp },
    { labelEn: 'Profile Complete', labelAr: 'أكمل البروفايل', value: funnel.profileCompleted },
    { labelEn: '10+ Items', labelAr: 'أضاف 10+ أصناف', value: funnel.addedTenPlusItems },
    { labelEn: 'QR Published', labelAr: 'نشر QR', value: funnel.qrPublished },
    { labelEn: 'Paid', labelAr: 'حوّل لمدفوع', value: funnel.convertedToPaid },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          {isAr ? 'النمو الفيروسي والإحالات (Powered by Mot7km)' : 'Growth Funnel & Viral Referrals'}
        </h1>
        <p className="text-xs text-muted-foreground">
          {isAr
            ? 'قمع التفعيل، معامل K-factor، ومكافآت المطاعم الجالبة للعملاء'
            : 'Activation funnel, K-factor referral leaderboard, and WhatsApp commission savings'}
        </p>
      </div>

      {/* WhatsApp & Commission Saved */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <span className="text-xs text-muted-foreground">
            {isAr ? 'إجمالي طلبات واتساب المرسلة' : 'Total WhatsApp Orders Sent'}
          </span>
          <p className="text-2xl font-black mt-1 tabular-nums">
            {funnel.whatsappOrdersTotal.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <span className="text-xs text-muted-foreground">
            {isAr ? 'العمولات الموفّرة للمطاعم' : 'Estimated Commission Saved'}
          </span>
          <p className="text-2xl font-black mt-1 tabular-nums text-emerald-600 dark:text-emerald-400">
            {funnel.estimatedCommissionSavedEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
          </p>
        </div>
      </div>

      {/* Activation Funnel */}
      <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <span>{isAr ? 'قمع التحويل (Activation Funnel)' : 'Activation Funnel'}</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {steps.map((s) => {
            const pct = Math.round((s.value / Math.max(1, funnel.signedUp)) * 100);
            return (
              <div key={s.labelEn} className="rounded-xl bg-surface-subtle/60 border border-border/60 p-3">
                <span className="text-[11px] text-muted-foreground block">
                  {isAr ? s.labelAr : s.labelEn}
                </span>
                <p className="text-xl font-black mt-1 tabular-nums">{s.value}</p>
                <span className="text-[11px] font-bold text-primary">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Referral Leaderboard */}
      <div className="rounded-2xl border border-border bg-surface overflow-x-auto">
        <div className="p-4 border-b border-border">
          <h2 className="text-sm font-bold">
            {isAr ? 'تقرير K-factor لشريط Powered by Mot7km' : 'Powered by Mot7km Referral Leaderboard'}
          </h2>
        </div>
        <table className="w-full text-xs text-start">
          <thead className="border-b border-border bg-surface-subtle/50 text-muted-foreground">
            <tr>
              <th className="p-3 text-start font-semibold">Tenant</th>
              <th className="p-3 text-start font-semibold">Clicks → Signups → Paid</th>
              <th className="p-3 text-start font-semibold">K-Factor</th>
              <th className="p-3 text-end font-semibold">Reward</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {leaders.map((row) => (
              <tr key={row.tenantId} className="hover:bg-surface-subtle/40">
                <td className="p-3">
                  <Link to={`/tenants/${row.tenantId}`} className="font-bold hover:text-primary">
                    {row.businessName}
                  </Link>
                  <p className="text-[11px] text-muted-foreground">{row.planId}</p>
                </td>
                <td className="p-3 tabular-nums">
                  {row.clicks} → {row.signups} →{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">{row.paidConversions}</strong>
                </td>
                <td className="p-3 font-mono font-bold">{row.kFactor.toFixed(2)}</td>
                <td className="p-3 text-end">
                  {can('override_plan') && (
                    <button
                      type="button"
                      onClick={async () => {
                        await superAdminApi.grantReferralReward(row.tenantId);
                        showToast(
                          isAr ? 'تم منح شهر Pro مجاني كمكافأة إحالة' : 'Granted 1 free Pro Brand month',
                          'success'
                        );
                        await load();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-primary/10 text-primary border border-primary/25 px-2.5 py-1 text-xs font-bold hover:bg-primary/20 cursor-pointer"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      <span>{isAr ? 'منح شهر Pro مجاني' : 'Grant 1 Pro Month'}</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GrowthPage;
