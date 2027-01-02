import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Gift, Link2, MessageCircle, Plus, Search, TrendingUp } from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchGrowthDataThunk,
  fetchPartnerReferralsThunk,
  grantReferralRewardThunk,
  upsertPartnerReferralThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import LtrNumber from '../../../src/components/ui/LtrNumber';

const GrowthPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const dispatch = useAppDispatch();

  const funnel = useAppSelector((state) => state.superAdmin.funnel);
  const leaders = useAppSelector((state) => state.superAdmin.referrals);
  const partners = useAppSelector((state) => state.superAdmin.partnerReferrals);

  const [searchParams] = useSearchParams();
  const tab: 'viral' | 'partners' =
    searchParams.get('tab') === 'partners' ? 'partners' : 'viral';
  const [newCode, setNewCode] = useState('');
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newCommission, setNewCommission] = useState(20);
  const [viralSearch, setViralSearch] = useState('');
  const [partnerSearch, setPartnerSearch] = useState('');

  useEffect(() => {
    void dispatch(fetchGrowthDataThunk());
    void dispatch(fetchPartnerReferralsThunk());
  }, [dispatch]);

  const filteredLeaders = useMemo(() => {
    const q = viralSearch.trim().toLowerCase();
    if (!q) return leaders;
    return leaders.filter(
      (row) =>
        row.businessName.toLowerCase().includes(q) ||
        row.slug.toLowerCase().includes(q) ||
        row.planId.toLowerCase().includes(q) ||
        row.tenantId.toLowerCase().includes(q)
    );
  }, [leaders, viralSearch]);

  const filteredPartners = useMemo(() => {
    const q = partnerSearch.trim().toLowerCase();
    if (!q) return partners;
    return partners.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.partnerName.toLowerCase().includes(q)
    );
  }, [partners, partnerSearch]);

  if (!funnel) return null;

  const steps = [
    { labelEn: 'Signed Up', labelAr: 'سجّل', value: funnel.signedUp },
    { labelEn: 'Profile Complete', labelAr: 'أكمل البروفايل', value: funnel.profileCompleted },
    { labelEn: '10+ Items', labelAr: 'أضاف 10+ أصناف', value: funnel.addedTenPlusItems },
    { labelEn: 'QR Published', labelAr: 'نشر QR', value: funnel.qrPublished },
    { labelEn: 'Paid', labelAr: 'حوّل لمدفوع', value: funnel.convertedToPaid },
  ];

  const totalPartnerVisits = partners.reduce((sum, p) => sum + p.visitsCount, 0);
  const totalPartnerPaid = partners.reduce((sum, p) => sum + p.paidCount, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'الإحالات وقمع النمو' : 'Referrals & Funnel'}
        subtitle={
          isAr
            ? 'شاهد عدد المطاعم في كل خطوة من التسجيل للدفع، والمطاعم والمندوبين الذين يجلبون عملاء جدد.'
            : 'Track how many restaurants go from signup to paid, and reward top referring restaurants and partners.'
        }
        icon={TrendingUp}
        iconVariant="emerald"
      />

      {tab === 'viral' && (
        <div className="space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'إجمالي طلبات واتساب المرسلة' : 'Total WhatsApp Orders Sent'}
                </span>
                <MessageCircle className="h-4 w-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {funnel.whatsappOrdersTotal.toLocaleString()}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC]">
                  {isAr ? 'عبر QR المنيو' : 'via QR menu'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'العمولات الموفّرة للمطاعم' : 'Estimated Commission Saved'}
                </span>
                <TrendingUp className="h-4 w-4 text-[#5EEAD4]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {funnel.estimatedCommissionSavedEgp.toLocaleString()}{' '}
                  <span className="text-xs font-semibold text-[#94A3B8]">
                    {isAr ? 'ج.م' : 'EGP'}
                  </span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4]">
                  {isAr ? '0% عمولة' : '0% commission'}
                </span>
              </div>
            </div>
          </div>

          {/* Activation Funnel */}
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#38BDF8]" />
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'قمع التحويل (Activation Funnel)' : 'Activation Funnel'}
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-[#94A3B8] tabular-nums">
                {funnel.signedUp} {isAr ? 'مطعم مسجّل' : 'total signups'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {steps.map((s) => {
                const pct = Math.round((s.value / Math.max(1, funnel.signedUp)) * 100);
                return (
                  <div
                    key={s.labelEn}
                    className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#050914]/70 p-3 space-y-2"
                  >
                    <span className="text-[11px] text-[#94A3B8] block truncate">
                      {isAr ? s.labelAr : s.labelEn}
                    </span>
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-xl font-extrabold text-[#F8FAFC] tabular-nums">
                        {s.value}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-[#7DD3FC] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#070D1D] overflow-hidden">
                      <div
                        className="h-full bg-[#38BDF8] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr
                    ? 'تقرير K-factor لشريط Powered by Mot7km'
                    : 'Powered by Mot7km Referral Leaderboard'}
                </h2>
                <span className="text-[11px] font-semibold text-[#94A3B8] tabular-nums">
                  {filteredLeaders.length} / {leaders.length}
                </span>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-[#64748B] absolute top-1/2 -translate-y-1/2 inset-s-3 pointer-events-none" />
                <input
                  type="text"
                  value={viralSearch}
                  onChange={(e) => setViralSearch(e.target.value)}
                  placeholder={isAr ? 'بحث بالمطعم...' : 'Search tenant...'}
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-8 pe-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>

            {filteredLeaders.length === 0 ? (
              <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-xs text-[#94A3B8]">
                {isAr ? 'لا توجد مطاعم مطابقة' : 'No matching referral tenants'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredLeaders.map((row) => (
                  <div
                    key={row.tenantId}
                    className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/tenants/${row.tenantId}`}
                          className="font-semibold text-sm text-[#F8FAFC] hover:text-[#7DD3FC] block truncate"
                        >
                          {row.businessName}
                        </Link>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-[#94A3B8]">
                          <span className="px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.06)] text-[#CBD5E1] font-medium">
                            {row.planId}
                          </span>
                          <LtrNumber variant="mono" className="truncate text-[#64748B]">
                            /{row.slug}
                          </LtrNumber>
                        </div>
                      </div>
                      <div className="shrink-0 text-end">
                        <span className="text-[10px] uppercase tracking-wider text-[#64748B] block">
                          K-Factor
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="text-sm font-extrabold text-[#7DD3FC] tabular-nums"
                        >
                          {row.kFactor.toFixed(2)}
                        </LtrNumber>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914]/70 p-2.5 text-center">
                      <div>
                        <span className="text-[10px] text-[#94A3B8] block">
                          {isAr ? 'النقرات' : 'Clicks'}
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="text-sm font-bold text-[#F8FAFC] tabular-nums"
                        >
                          {row.clicks}
                        </LtrNumber>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#94A3B8] block">
                          {isAr ? 'التسجيلات' : 'Signups'}
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="text-sm font-bold text-[#F8FAFC] tabular-nums"
                        >
                          {row.signups}
                        </LtrNumber>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#94A3B8] block">
                          {isAr ? 'مدفوع' : 'Paid'}
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="text-sm font-bold text-[#5EEAD4] tabular-nums"
                        >
                          {row.paidConversions}
                        </LtrNumber>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[rgba(255,255,255,0.07)]">
                      <span className="text-[11px] text-[#94A3B8] tabular-nums">
                        {isAr ? 'مكافآت:' : 'Granted:'}{' '}
                        <LtrNumber variant="mono" className="font-semibold text-[#CBD5E1]">
                          {row.rewardGrantedMonths}m
                        </LtrNumber>
                      </span>
                      {can('override_plan') ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await dispatch(grantReferralRewardThunk(row.tenantId));
                            showToast(
                              isAr
                                ? 'تم منح شهر Pro مجاني كمكافأة إحالة'
                                : 'Granted 1 free Pro Brand month',
                              'success'
                            );
                          }}
                          className="btn-vip-gold inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          <Gift className="h-3.5 w-3.5" />
                          <span>{isAr ? 'منح شهر Pro مجاني' : 'Grant 1 Pro Month'}</span>
                        </button>
                      ) : (
                        <span className="text-[#64748B]">—</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'partners' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'إجمالي زيارات أكواد الشركاء' : 'Tracked Partner ?ref= Visits'}
                </span>
                <Link2 className="h-4 w-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {totalPartnerVisits.toLocaleString()}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC]">
                  {partners.length} {isAr ? 'شريك' : 'partners'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'الاشتراكات المدفوعة من الشركاء' : 'Partner Paid Conversions'}
                </span>
                <TrendingUp className="h-4 w-4 text-[#5EEAD4]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {totalPartnerPaid}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4]">
                  {totalPartnerVisits > 0
                    ? `${Math.round((totalPartnerPaid / totalPartnerVisits) * 100)}%`
                    : '0%'}{' '}
                  {isAr ? 'تحويل' : 'conv.'}
                </span>
              </div>
            </div>
          </div>

          {can('manage_growth') && (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                dir="ltr"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                placeholder="ahmed_sales"
                className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 num-mono text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
              <input
                type="text"
                value={newPartnerName}
                onChange={(e) => setNewPartnerName(e.target.value)}
                placeholder={isAr ? 'اسم الشريك أو المندوب' : 'Partner / Sales rep name'}
                className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
              <input
                type="number"
                min={1}
                max={50}
                value={newCommission}
                onChange={(e) => setNewCommission(Number(e.target.value))}
                placeholder="Commission %"
                className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 num-mono text-xs text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newCode.trim() || !newPartnerName.trim()) return;
                  await dispatch(
                    upsertPartnerReferralThunk({
                      id: `pr-${Date.now()}`,
                      code: newCode.trim(),
                      partnerName: newPartnerName.trim(),
                      commissionPercent: newCommission,
                      rewardPerConversionEgp: newCommission * 10,
                      isActive: true,
                      visitsCount: 0,
                      demoOpensCount: 0,
                      leadsCount: 0,
                      paidCount: 0,
                      createdAt: new Date().toISOString(),
                    })
                  );
                  setNewCode('');
                  setNewPartnerName('');
                  showToast(isAr ? 'تم إنشاء كود الإحالة' : 'Referral code created', 'success');
                }}
                className="btn-primary min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-bold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إنشاء كود ?ref=' : 'Create ?ref= Code'}</span>
              </button>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'أكواد الشركاء (?ref=)' : 'Partner ?ref= Attribution'}
                </h2>
                <span className="text-[11px] font-semibold text-[#94A3B8] tabular-nums">
                  {filteredPartners.length} / {partners.length}
                </span>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-[#64748B] absolute top-1/2 -translate-y-1/2 inset-s-3 pointer-events-none" />
                <input
                  type="text"
                  value={partnerSearch}
                  onChange={(e) => setPartnerSearch(e.target.value)}
                  placeholder={isAr ? 'بحث بالكود أو اسم الشريك...' : 'Search code or partner...'}
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-8 pe-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>

            {filteredPartners.length === 0 ? (
              <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-xs text-[#94A3B8]">
                {isAr ? 'لا توجد أكواد شركاء مطابقة' : 'No matching partner codes'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredPartners.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#F8FAFC] truncate">
                          {p.partnerName}
                        </p>
                        <LtrNumber
                          variant="mono"
                          className="mt-1 inline-block text-xs font-bold text-[#7DD3FC]"
                        >
                          ?ref={p.code}
                        </LtrNumber>
                      </div>
                      <button
                        type="button"
                        disabled={!can('manage_growth')}
                        onClick={async () => {
                          await dispatch(
                            upsertPartnerReferralThunk({ ...p, isActive: !p.isActive })
                          );
                        }}
                        className={`shrink-0 px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors ${
                          p.isActive
                            ? 'bg-[#14B8A6]/15 border-[#14B8A6]/35 text-[#5EEAD4]'
                            : 'bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.10)] text-[#94A3B8]'
                        }`}
                      >
                        {p.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'متوقف' : 'Paused'}
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2 rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914]/70 p-2.5 text-center">
                      <div>
                        <span className="text-[10px] text-[#94A3B8] block">
                          {isAr ? 'زيارات' : 'Visits'}
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="text-xs font-bold text-[#F8FAFC] tabular-nums"
                        >
                          {p.visitsCount}
                        </LtrNumber>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#94A3B8] block">
                          {isAr ? 'ديمو' : 'Demo'}
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="text-xs font-bold text-[#F8FAFC] tabular-nums"
                        >
                          {p.demoOpensCount}
                        </LtrNumber>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#94A3B8] block">
                          {isAr ? 'عملاء' : 'Leads'}
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="text-xs font-bold text-[#F8FAFC] tabular-nums"
                        >
                          {p.leadsCount}
                        </LtrNumber>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#94A3B8] block">
                          {isAr ? 'مدفوع' : 'Paid'}
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="text-xs font-bold text-[#5EEAD4] tabular-nums"
                        >
                          {p.paidCount}
                        </LtrNumber>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[rgba(255,255,255,0.07)] text-[11px] text-[#94A3B8]">
                      <span>{isAr ? 'العمولة' : 'Commission'}</span>
                      <LtrNumber variant="mono" className="font-semibold text-[#CBD5E1] tabular-nums">
                        {p.commissionPercent}% ({p.rewardPerConversionEgp} EGP)
                      </LtrNumber>
                    </div>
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

export default GrowthPage;
