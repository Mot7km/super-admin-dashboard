import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  MessageCircle,
  Rocket,
  Search,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchRoadmapWaitlistThunk,
  fetchWebsiteLeadsThunk,
  updateWaitlistStatusThunk,
  updateWebsiteLeadThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { useToast } from '../../../src/components/common/useToast';
import { DataTable, type DataTableColumn } from '../../../src/components/common/table';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import Select from '../../../src/components/ui/Select';
import Tabs from '../../../src/components/ui/Tabs';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type {
  RoadmapModuleKey,
  RoadmapWaitlistEntry,
  WebsiteLead,
  WebsiteLeadStage,
} from '../../../src/types/superAdmin';

const STAGE_BADGE_MAP: Record<WebsiteLeadStage, string> = {
  new: 'bg-[#38BDF8]/14 text-[#7DD3FC] border border-[#38BDF8]/30',
  preview_built: 'bg-[#FBBF24]/14 text-[#FBBF24] border border-[#FBBF24]/30',
  trial_14d: 'bg-[#14B8A6]/14 text-[#5EEAD4] border border-[#14B8A6]/30',
  paid: 'bg-[#34D399]/14 text-[#34D399] border border-[#34D399]/30',
  lost: 'bg-[#F43F5E]/14 text-[#FDA4AF] border border-[#F43F5E]/30',
};

const LeadsCrmPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_leads');
  const dispatch = useAppDispatch();

  const leads = useAppSelector((state) => state.superAdmin.websiteLeads);
  const waitlist = useAppSelector((state) => state.superAdmin.roadmapWaitlist);

  const [tab, setTab] = useState<'leads' | 'waitlist'>('leads');
  const [stageFilter, setStageFilter] = useState<'all' | WebsiteLeadStage>('all');
  const [moduleFilter, setModuleFilter] = useState<'all' | RoadmapModuleKey>('all');
  const [search, setSearch] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    void dispatch(fetchWebsiteLeadsThunk('all'));
    void dispatch(fetchRoadmapWaitlistThunk());
  }, [dispatch]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (stageFilter !== 'all' && lead.stage !== stageFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          lead.venueName.toLowerCase().includes(q) ||
          lead.phone.includes(q) ||
          (lead.refCode ?? '').toLowerCase().includes(q) ||
          (lead.utmSource ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, stageFilter, search]);

  const filteredWaitlist = useMemo(() => {
    if (moduleFilter === 'all') return waitlist;
    return waitlist.filter((w) => w.moduleKey === moduleFilter);
  }, [waitlist, moduleFilter]);

  const selectedLead = useMemo<WebsiteLead | null>(() => {
    return filteredLeads.find((l) => l.id === selectedLeadId) ?? filteredLeads[0] ?? null;
  }, [filteredLeads, selectedLeadId]);

  const newCount = leads.filter((l) => l.stage === 'new').length;
  const activeCount = leads.filter(
    (l) => l.stage === 'preview_built' || l.stage === 'trial_14d'
  ).length;
  const paidCount = leads.filter((l) => l.stage === 'paid').length;

  const handleStageChange = async (lead: WebsiteLead, nextStage: WebsiteLeadStage) => {
    const res = await dispatch(updateWebsiteLeadThunk({ id: lead.id, stage: nextStage }));
    if (updateWebsiteLeadThunk.fulfilled.match(res)) {
      showToast(
        isAr ? `تم نقل ${lead.venueName} إلى ${nextStage}` : `Updated ${lead.venueName} -> ${nextStage}`,
        'success'
      );
    }
  };

  const waitlistColumns: DataTableColumn<RoadmapWaitlistEntry>[] = [
    {
      id: 'module',
      header: 'Module',
      accessorKey: 'moduleKey',
      sortable: true,
      minWidth: '120px',
      cell: ({ row: w }) => (
        <LtrNumber variant="mono" className="font-bold text-[#7DD3FC]">
          {w.moduleKey}
        </LtrNumber>
      ),
    },
    {
      id: 'venue',
      header: 'Venue',
      accessorKey: 'venueName',
      sortable: true,
      cell: ({ row: w }) => <span className="font-semibold text-[#F8FAFC]">{w.venueName}</span>,
    },
    {
      id: 'contact',
      header: 'Contact',
      accessorKey: 'phone',
      cell: ({ row: w }) => (
        <LtrNumber variant="mono" className="text-[#CBD5E1]">
          {w.phone} · {w.email}
        </LtrNumber>
      ),
    },
    {
      id: 'ref',
      header: '?ref',
      accessorKey: 'refCode',
      sortable: true,
      cell: ({ row: w }) => (
        <LtrNumber variant="mono" className="text-[#94A3B8]">
          {w.refCode ?? '—'}
        </LtrNumber>
      ),
    },
    {
      id: 'status',
      header: 'Beta Status',
      align: 'end',
      accessorKey: 'status',
      sortable: true,
      cell: ({ row: w }) => (
        <div className="inline-block w-36">
          <Select
            disabled={!canEdit}
            value={w.status}
            onChange={async (val) => {
              await dispatch(
                updateWaitlistStatusThunk({
                  id: w.id,
                  status: val as RoadmapWaitlistEntry['status'],
                })
              );
              showToast(
                isAr ? `تم تحديث حالة ${w.venueName}` : `Updated ${w.venueName}`,
                'success'
              );
            }}
            options={[
              { value: 'waiting', label: 'Waiting' },
              { value: 'invited_beta', label: 'Invited Beta' },
              { value: 'activated', label: 'Activated' },
            ]}
          />
        </div>
      ),
    },
  ];

  const handleExportWaitlistCsv = () => {
    const header = 'Module,Venue,Phone,Email,RefCode,Status,CreatedAt';
    const rows = filteredWaitlist.map(
      (w) =>
        `"${w.moduleKey}","${w.venueName}","${w.phone}","${w.email}","${w.refCode ?? ''}","${w.status}","${w.createdAt}"`
    );
    const uri = encodeURI('data:text/csv;charset=utf-8,' + [header, ...rows].join('\n'));
    const link = document.createElement('a');
    link.href = uri;
    link.download = `mot7km_roadmap_waitlist_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(isAr ? 'تم تصدير قائمة الانتظار CSV' : 'Waitlist exported as CSV', 'info');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'العملاء المحتملون (CRM) وقائمة الانتظار' : 'Leads CRM & Roadmap Waitlist'}
        subtitle={
          isAr
            ? 'طلبات نماذج /contact و/demo و/pricing وقائمة انتظار وحدات OS القادمة'
            : 'Inbound leads pipeline + OS Roadmap beta waitlist management'
        }
        icon={Users}
        iconVariant="primary"
        badges={[
          {
            text: `${newCount} ${isAr ? 'جديد' : 'new'}`,
            variant: 'warning',
            isLive: true,
          },
        ]}
      >
        {tab === 'leads' ? (
          <SegmentedControl<'all' | WebsiteLeadStage>
            selectedValue={stageFilter}
            onChange={setStageFilter}
            options={[
              { value: 'all', label: isAr ? 'الكل' : 'All' },
              { value: 'new', label: 'New' },
              { value: 'preview_built', label: 'Preview' },
              { value: 'trial_14d', label: '14d Trial' },
              { value: 'paid', label: 'Paid' },
              { value: 'lost', label: 'Lost' },
            ]}
          />
        ) : (
          <button
            type="button"
            onClick={handleExportWaitlistCsv}
            className="btn-secondary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
          </button>
        )}
      </PageHeader>

      <Tabs<'leads' | 'waitlist'>
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'leads', label: isAr ? 'خط أنابيب المبيعات (Leads)' : 'Leads Pipeline', icon: Users },
          { key: 'waitlist', label: isAr ? 'قائمة انتظار الميزات (Waitlist)' : 'Roadmap Waitlist', icon: Rocket },
        ]}
      />

      {tab === 'leads' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <TelemetryKpiCard
              title={isAr ? 'إجمالي الطلبات' : 'Total Leads'}
              value={leads.length}
              icon={Users}
              variant="primary"
            />
            <TelemetryKpiCard
              title={isAr ? 'بانتظار المتابعة (New)' : 'New Inbound'}
              value={newCount}
              icon={Sparkles}
              variant="warning"
            />
            <TelemetryKpiCard
              title={isAr ? 'نموذج / تجربة نشطة' : 'Preview & 14d Trial'}
              value={activeCount}
              icon={Tag}
              variant="info"
            />
            <TelemetryKpiCard
              title={isAr ? 'تم التحويل لمدفوع' : 'Converted Paid'}
              value={paidCount}
              icon={CheckCircle2}
              variant="success"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 surface-card rounded-[20px] p-3.5 space-y-3">
              <div className="relative">
                <Search className="h-4 w-4 text-[#94A3B8] absolute top-3 inset-s-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    isAr ? 'بحث بالاسم، الهاتف، كود ?ref، أو UTM...' : 'Search venue, phone, ref, UTM...'
                  }
                  className="w-full min-h-[40px] rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] ps-9 pe-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pe-1">
                {filteredLeads.map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => {
                      setSelectedLeadId(lead.id);
                      setNoteDraft({ id: lead.id, text: lead.notes ?? '' });
                    }}
                    className={`w-full text-start p-3 rounded-xl border transition cursor-pointer ${
                      selectedLead?.id === lead.id
                        ? 'border-[#38BDF8]/55 bg-[#106BA3]/14 ring-1 ring-[#38BDF8]/25'
                        : 'glass-obsidian-recessed hover:border-[rgba(255,255,255,0.18)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F8FAFC]">{lead.venueName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${STAGE_BADGE_MAP[lead.stage]}`}
                      >
                        {lead.stage}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                      <span>{lead.industry}</span>
                      <span>·</span>
                      <span>
                        <LtrNumber variant="mono">{lead.branchesCount}</LtrNumber>{' '}
                        {isAr ? 'فروع' : 'branches'}
                      </span>
                      <span>·</span>
                      <LtrNumber variant="mono" className="text-[#7DD3FC]">
                        {lead.sourcePage}
                      </LtrNumber>
                      {lead.refCode && (
                        <span className="px-1.5 py-0.5 rounded bg-[#FBBF24]/14 border border-[#FBBF24]/30 text-[#FBBF24]">
                          <LtrNumber variant="mono">?ref={lead.refCode}</LtrNumber>
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 surface-card rounded-[20px] p-5 space-y-4 text-xs">
              {!selectedLead ? (
                <p className="text-center text-[#94A3B8] py-12">
                  {isAr ? 'لا توجد طلبات مطابقة' : 'No matching leads'}
                </p>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-[#F8FAFC]">{selectedLead.venueName}</h2>
                      <p className="text-[#94A3B8] mt-0.5">
                        {selectedLead.industry} ·{' '}
                        <LtrNumber variant="mono">{selectedLead.branchesCount}</LtrNumber>{' '}
                        {isAr ? 'فرع' : 'branch(es)'}
                      </p>
                    </div>
                    {selectedLead.brandColorHex && (
                      <div className="flex items-center gap-1.5 rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#0B1226] px-2.5 py-1">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-[rgba(255,255,255,0.2)]"
                          style={{ backgroundColor: selectedLead.brandColorHex }}
                        />
                        <LtrNumber variant="mono" className="text-[11px] text-[#CBD5E1]">
                          {selectedLead.brandColorHex}
                        </LtrNumber>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 glass-obsidian-recessed p-3.5">
                    <div>
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'المصدر' : 'Source Page'}
                      </span>
                      <LtrNumber variant="mono" className="font-bold text-[#7DD3FC]">
                        {selectedLead.sourcePage}
                      </LtrNumber>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'الباقة المختارة' : 'Selected Plan'}
                      </span>
                      <LtrNumber
                        variant="mono"
                        className={`font-bold ${
                          selectedLead.selectedPlan === 'pro_brand'
                            ? 'text-[#F3D98B]'
                            : 'text-[#F8FAFC]'
                        }`}
                      >
                        {selectedLead.selectedPlan ?? '—'}
                      </LtrNumber>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#94A3B8] block">Referral (?ref)</span>
                      <LtrNumber variant="mono" className="text-[#CBD5E1]">
                        {selectedLead.refCode ?? 'direct'}
                      </LtrNumber>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#94A3B8] block">UTM</span>
                      <LtrNumber variant="mono" className="text-[#CBD5E1]">
                        {[selectedLead.utmSource, selectedLead.utmCampaign].filter(Boolean).join(' / ') ||
                          '—'}
                      </LtrNumber>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#94A3B8] block">
                      {isAr ? 'مرحلة التحويل (Pipeline Stage)' : 'Pipeline Stage'}
                    </span>
                    <Select
                      disabled={!canEdit}
                      value={selectedLead.stage}
                      onChange={(val) => void handleStageChange(selectedLead, val as WebsiteLeadStage)}
                      options={[
                        { value: 'new', label: 'New' },
                        { value: 'preview_built', label: 'Preview Built' },
                        { value: 'trial_14d', label: '14-Day Trial' },
                        { value: 'paid', label: 'Paid (Starter/Pro)' },
                        { value: 'lost', label: 'Lost' },
                      ]}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#94A3B8] block">
                      {isAr ? 'ملاحظات المبيعات والـ Onboarding' : 'Sales & Onboarding Notes'}
                    </span>
                    <textarea
                      rows={3}
                      disabled={!canEdit}
                      value={
                        noteDraft?.id === selectedLead.id
                          ? noteDraft.text
                          : (selectedLead.notes ?? '')
                      }
                      onChange={(e) => setNoteDraft({ id: selectedLead.id, text: e.target.value })}
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                    {canEdit && (
                      <button
                        type="button"
                        onClick={async () => {
                          const nextNotes =
                            noteDraft?.id === selectedLead.id
                              ? noteDraft.text
                              : (selectedLead.notes ?? '');
                          await dispatch(
                            updateWebsiteLeadThunk({
                              id: selectedLead.id,
                              stage: selectedLead.stage,
                              notes: nextNotes,
                            })
                          );
                          showToast(isAr ? 'تم حفظ الملاحظات' : 'Notes saved', 'success');
                        }}
                        className="btn-primary min-h-[38px] rounded-xl px-4 py-1.5 font-bold cursor-pointer"
                      >
                        {isAr ? 'حفظ الملاحظات' : 'Save Notes'}
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[rgba(255,255,255,0.08)]">
                    <a
                      href={`https://wa.me/${selectedLead.phone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp-solid min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 font-bold"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>
                        {isAr ? 'مراسلة عبر واتساب' : 'WhatsApp'}{' '}
                        (<LtrNumber variant="mono">{selectedLead.phone}</LtrNumber>)
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {tab === 'waitlist' && (
        <div className="space-y-4 text-xs">
          <div className="w-60">
            <Select
              value={moduleFilter}
              onChange={(val) => setModuleFilter(val as 'all' | RoadmapModuleKey)}
              options={[
                { value: 'all', label: isAr ? 'كل الوحدات' : 'All Modules' },
                { value: 'pos', label: 'Cloud POS' },
                { value: 'staff_ops', label: 'Staff Ops' },
                { value: 'kds', label: 'Kitchen Display (KDS)' },
                { value: 'inventory', label: 'Inventory & Costing' },
              ]}
            />
          </div>

          <DataTable
            data={filteredWaitlist}
            columns={waitlistColumns}
            keyExtractor={(w) => w.id}
            enableSelection
            stickyFirstColumn
            maxHeight="54dvh"
            mobileCards
            search={{
              placeholder: isAr ? 'بحث بالمطعم أو الهاتف أو ?ref...' : 'Search venue, phone, ?ref...',
            }}
            pagination={{ pageSize: 10, pageSizeOptions: [10, 25, 50] }}
          />
        </div>
      )}
    </div>
  );
};

export default LeadsCrmPage;
