import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Link2, MessageCircle, Plus, TrendingUp } from 'lucide-react';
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
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { useToast } from '../../../src/components/common/useToast';
import { DataTable, type DataTableColumn } from '../../../src/components/common/table';
import Tabs from '../../../src/components/ui/Tabs';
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

  const [tab, setTab] = useState<'viral' | 'partners'>('viral');
  const [newCode, setNewCode] = useState('');
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newCommission, setNewCommission] = useState(20);

  useEffect(() => {
    void dispatch(fetchGrowthDataThunk());
    void dispatch(fetchPartnerReferralsThunk());
  }, [dispatch]);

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

  const leaderColumns: DataTableColumn<(typeof leaders)[number]>[] = [
    {
      id: 'tenant',
      header: 'Tenant',
      accessorKey: 'businessName',
      sortable: true,
      minWidth: '180px',
      cell: ({ row }) => (
        <div>
          <Link
            to={`/tenants/${row.tenantId}`}
            className="font-bold text-[#F8FAFC] hover:text-[#7DD3FC]"
          >
            {row.businessName}
          </Link>
          <p className="text-[11px] text-[#94A3B8]">{row.planId}</p>
        </div>
      ),
    },
    {
      id: 'funnel',
      header: 'Clicks → Signups → Paid',
      accessorKey: 'paidConversions',
      sortable: true,
      cell: ({ row }) => (
        <span className="text-[#CBD5E1]">
          <LtrNumber variant="mono">
            {row.clicks} → {row.signups} →{' '}
          </LtrNumber>
          <LtrNumber variant="mono" className="font-bold text-[#5EEAD4]">
            {row.paidConversions}
          </LtrNumber>
        </span>
      ),
    },
    {
      id: 'kFactor',
      header: 'K-Factor',
      accessorKey: 'kFactor',
      sortable: true,
      cell: ({ row }) => (
        <LtrNumber variant="mono" className="font-bold text-[#7DD3FC]">
          {row.kFactor.toFixed(2)}
        </LtrNumber>
      ),
    },
    {
      id: 'reward',
      header: 'Reward',
      align: 'end',
      cell: ({ row }) =>
        can('override_plan') ? (
          <button
            type="button"
            onClick={async () => {
              await dispatch(grantReferralRewardThunk(row.tenantId));
              showToast(
                isAr ? 'تم منح شهر Pro مجاني كمكافأة إحالة' : 'Granted 1 free Pro Brand month',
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
        ),
    },
  ];

  const partnerColumns: DataTableColumn<(typeof partners)[number]>[] = [
    {
      id: 'code',
      header: '?ref Code',
      accessorKey: 'code',
      sortable: true,
      minWidth: '150px',
      cell: ({ row: p }) => (
        <LtrNumber variant="mono" className="font-bold text-[#7DD3FC]">
          ?ref={p.code}
        </LtrNumber>
      ),
    },
    {
      id: 'partnerName',
      header: 'Partner',
      accessorKey: 'partnerName',
      sortable: true,
      cell: ({ row: p }) => <span className="font-semibold text-[#F8FAFC]">{p.partnerName}</span>,
    },
    {
      id: 'funnel',
      header: 'Visits → Demo → Leads → Paid',
      accessorKey: 'paidCount',
      sortable: true,
      cell: ({ row: p }) => (
        <span className="text-[#CBD5E1]">
          <LtrNumber variant="mono">
            {p.visitsCount} → {p.demoOpensCount} → {p.leadsCount} →{' '}
          </LtrNumber>
          <LtrNumber variant="mono" className="font-bold text-[#5EEAD4]">
            {p.paidCount}
          </LtrNumber>
        </span>
      ),
    },
    {
      id: 'commission',
      header: 'Commission',
      accessorKey: 'commissionPercent',
      sortable: true,
      cell: ({ row: p }) => (
        <LtrNumber variant="mono" className="text-[#CBD5E1]">
          {p.commissionPercent}% ({p.rewardPerConversionEgp} EGP)
        </LtrNumber>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      align: 'end',
      accessorKey: 'isActive',
      sortable: true,
      cell: ({ row: p }) => (
        <button
          type="button"
          disabled={!can('manage_growth')}
          onClick={async () => {
            await dispatch(upsertPartnerReferralThunk({ ...p, isActive: !p.isActive }));
          }}
          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
            p.isActive
              ? 'bg-[#14B8A6]/14 border-[#14B8A6]/35 text-[#5EEAD4]'
              : 'bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.10)] text-[#94A3B8]'
          }`}
        >
          {p.isActive ? (isAr ? 'نشط' : 'Active') : isAr ? 'متوقف' : 'Paused'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'النمو، الشركاء (?ref=)، والإحالات الفيروسية' : 'Growth, Attribution (?ref=) & Referrals'}
        subtitle={
          isAr
            ? 'قمع التفعيل، شريط Powered by Mot7km، ومحرك تتبع أكواد المندوبين والشركاء'
            : 'Activation funnel, Powered by Mot7km K-factor, and partner ?ref=/UTM attribution engine'
        }
        icon={TrendingUp}
        iconVariant="emerald"
      />

      <Tabs<'viral' | 'partners'>
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'viral', label: isAr ? 'إحالات المطاعم (K-Factor)' : 'Viral Tenant Referrals', icon: TrendingUp },
          { key: 'partners', label: isAr ? 'شركاء التسويق وتتبع ?ref=' : 'Partner ?ref= Attribution', icon: Link2 },
        ]}
      />

      {tab === 'viral' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TelemetryKpiCard
              title={isAr ? 'إجمالي طلبات واتساب المرسلة' : 'Total WhatsApp Orders Sent'}
              value={funnel.whatsappOrdersTotal.toLocaleString()}
              icon={MessageCircle}
              variant="primary"
            />
            <TelemetryKpiCard
              title={isAr ? 'العمولات الموفّرة للمطاعم' : 'Estimated Commission Saved'}
              value={`${funnel.estimatedCommissionSavedEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
              icon={TrendingUp}
              variant="success"
            />
          </div>

          <div className="surface-card rounded-[20px] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#38BDF8]" />
              <span>{isAr ? 'قمع التحويل (Activation Funnel)' : 'Activation Funnel'}</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {steps.map((s) => {
                const pct = Math.round((s.value / Math.max(1, funnel.signedUp)) * 100);
                return (
                  <div key={s.labelEn} className="glass-obsidian-recessed p-3.5">
                    <span className="text-[11px] text-[#94A3B8] block">
                      {isAr ? s.labelAr : s.labelEn}
                    </span>
                    <p className="text-xl font-black text-[#F8FAFC] mt-1">
                      <LtrNumber variant="display">{s.value}</LtrNumber>
                    </p>
                    <LtrNumber variant="mono" className="text-[11px] font-bold text-[#7DD3FC]">
                      {pct}%
                    </LtrNumber>
                  </div>
                );
              })}
            </div>
          </div>

          <DataTable
            title={
              isAr
                ? 'تقرير K-factor لشريط Powered by Mot7km'
                : 'Powered by Mot7km Referral Leaderboard'
            }
            data={leaders}
            columns={leaderColumns}
            keyExtractor={(row) => row.tenantId}
            enableSelection
            stickyFirstColumn
            maxHeight="52dvh"
            mobileCards
            search={{
              placeholder: isAr ? 'بحث بالمطعم...' : 'Search tenant...',
            }}
            pagination={{ pageSize: 10, pageSizeOptions: [10, 25, 50] }}
          />
        </div>
      )}

      {tab === 'partners' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TelemetryKpiCard
              title={isAr ? 'إجمالي زيارات أكواد الشركاء' : 'Tracked Partner ?ref= Visits'}
              value={totalPartnerVisits.toLocaleString()}
              icon={Link2}
              variant="info"
            />
            <TelemetryKpiCard
              title={isAr ? 'الاشتراكات المدفوعة من الشركاء' : 'Partner Paid Conversions'}
              value={totalPartnerPaid}
              icon={TrendingUp}
              variant="success"
            />
          </div>

          {can('manage_growth') && (
            <div className="surface-card rounded-[20px] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                dir="ltr"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                placeholder="ahmed_sales"
                className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
              <input
                type="text"
                value={newPartnerName}
                onChange={(e) => setNewPartnerName(e.target.value)}
                placeholder={isAr ? 'اسم الشريك أو المندوب' : 'Partner / Sales rep name'}
                className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
              <input
                type="number"
                min={1}
                max={50}
                value={newCommission}
                onChange={(e) => setNewCommission(Number(e.target.value))}
                placeholder="Commission %"
                className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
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
                className="btn-primary min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إنشاء كود ?ref=' : 'Create ?ref= Code'}</span>
              </button>
            </div>
          )}

          <DataTable
            data={partners}
            columns={partnerColumns}
            keyExtractor={(p) => p.id}
            enableSelection
            stickyFirstColumn
            maxHeight="52dvh"
            mobileCards
            search={{
              placeholder: isAr ? 'بحث بالكود أو اسم الشريك...' : 'Search code or partner...',
            }}
            pagination={{ pageSize: 10, pageSizeOptions: [10, 25, 50] }}
          />
        </div>
      )}
    </div>
  );
};

export default GrowthPage;
