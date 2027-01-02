import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  MessageCircle,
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
import { useToast } from '../../../src/components/common/useToast';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type {
  RoadmapModuleKey,
  RoadmapWaitlistEntry,
  WebsiteLead,
  WebsiteLeadStage,
} from '../../../src/types/superAdmin';

const STAGE_BADGE_MAP: Record<WebsiteLeadStage, string> = {
  new: 'bg-[#38BDF8]/15 text-[#7DD3FC]',
  preview_built: 'bg-[#FBBF24]/15 text-[#FBBF24]',
  trial_14d: 'bg-[#14B8A6]/15 text-[#5EEAD4]',
  paid: 'bg-[#34D399]/15 text-[#34D399]',
  lost: 'bg-[#F43F5E]/15 text-[#FDA4AF]',
};

const STAGE_DOT_MAP: Record<WebsiteLeadStage, string> = {
  new: 'bg-[#38BDF8]',
  preview_built: 'bg-[#FBBF24]',
  trial_14d: 'bg-[#14B8A6]',
  paid: 'bg-[#34D399]',
  lost: 'bg-[#F43F5E]',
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

  const [searchParams] = useSearchParams();
  const tab: 'leads' | 'waitlist' =
    searchParams.get('tab') === 'waitlist' ? 'waitlist' : 'leads';
  const [stageFilter, setStageFilter] = useState<'all' | WebsiteLeadStage>('all');
  const [moduleFilter, setModuleFilter] = useState<'all' | RoadmapModuleKey>('all');
  const [search, setSearch] = useState('');
  const [waitlistSearch, setWaitlistSearch] = useState('');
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
    return waitlist.filter((w) => {
      if (moduleFilter !== 'all' && w.moduleKey !== moduleFilter) return false;
      if (waitlistSearch.trim()) {
        const q = waitlistSearch.trim().toLowerCase();
        return (
          w.venueName.toLowerCase().includes(q) ||
          w.phone.toLowerCase().includes(q) ||
          w.email.toLowerCase().includes(q) ||
          w.moduleKey.toLowerCase().includes(q) ||
          (w.refCode ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [waitlist, moduleFilter, waitlistSearch]);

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
        title={isAr ? 'العملاء المحتملون وقائمة الانتظار' : 'Leads & Waitlist'}
        subtitle={
          isAr
            ? 'طلبات المطاعم من نماذج الموقع وتابع مراحلهم، بالإضافة إلى المسجلين في انتظار الميزات القادمة.'
            : 'Restaurants requesting a menu or trial from mot7km.store, plus signups waiting for upcoming POS/KDS features.'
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
            className="btn-secondary min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
          </button>
        )}
      </PageHeader>

      {tab === 'leads' && (
        <>
          {/* Dense KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                stageFilter === 'all'
                  ? 'border-[#38BDF8]/55 bg-[#0B152D]'
                  : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">{isAr ? 'إجمالي الطلبات' : 'Total Leads'}</span>
                <Users className="h-4 w-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {leads.length}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC]">
                  {isAr ? 'الكل' : 'All'}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStageFilter(stageFilter === 'new' ? 'all' : 'new')}
              className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                stageFilter === 'new'
                  ? 'border-[#FBBF24]/55 bg-[#0B152D]'
                  : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'بانتظار المتابعة (New)' : 'New Inbound'}
                </span>
                <Sparkles className="h-4 w-4 text-[#FBBF24]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {newCount}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FBBF24]/15 text-[#FBBF24]">
                  {isAr ? 'جديد' : 'Inbound'}
                </span>
              </div>
            </button>

            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'نموذج / تجربة نشطة' : 'Preview & 14d Trial'}
                </span>
                <Tag className="h-4 w-4 text-[#7DD3FC]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {activeCount}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4]">
                  {isAr ? 'قيد المتابعة' : 'In pipeline'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStageFilter(stageFilter === 'paid' ? 'all' : 'paid')}
              className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                stageFilter === 'paid'
                  ? 'border-[#34D399]/55 bg-[#0B152D]'
                  : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-medium">
                  {isAr ? 'تم التحويل لمدفوع' : 'Converted Paid'}
                </span>
                <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                  {paidCount}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#34D399]/15 text-[#34D399]">
                  {leads.length > 0 ? `${Math.round((paidCount / leads.length) * 100)}%` : '0%'}
                </span>
              </div>
            </button>
          </div>

          {/* Split View: Dense List + Detail Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-6 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'قائمة العملاء المحتملين' : 'Inbound Leads Queue'}
                </h2>
                <span className="text-[11px] text-[#94A3B8] tabular-nums">
                  {filteredLeads.length} / {leads.length}
                </span>
              </div>

              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#64748B] absolute top-1/2 -translate-y-1/2 inset-s-3 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    isAr ? 'بحث بالاسم، الهاتف، كود ?ref، أو UTM...' : 'Search venue, phone, ref, UTM...'
                  }
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-8 pe-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>

              {filteredLeads.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-8 text-center">
                  {isAr ? 'لا توجد طلبات مطابقة' : 'No matching leads'}
                </p>
              ) : (
                <div className="divide-y divide-[rgba(255,255,255,0.06)] max-h-[540px] overflow-y-auto pe-1">
                  {filteredLeads.map((lead) => {
                    const isSelected = selectedLead?.id === lead.id;
                    return (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => {
                          setSelectedLeadId(lead.id);
                          setNoteDraft({ id: lead.id, text: lead.notes ?? '' });
                        }}
                        className={`w-full text-start flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-lg transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#38BDF8]/12'
                            : 'hover:bg-[rgba(255,255,255,0.04)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${STAGE_DOT_MAP[lead.stage]}`}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                              {lead.venueName}
                            </p>
                            <p className="text-[11px] text-[#94A3B8] truncate">
                              {lead.industry} ·{' '}
                              <LtrNumber variant="mono" className="tabular-nums">
                                {lead.branchesCount}
                              </LtrNumber>{' '}
                              {isAr ? 'فروع' : 'br.'} ·{' '}
                              <LtrNumber variant="mono" className="text-[#7DD3FC]">
                                {lead.sourcePage}
                              </LtrNumber>
                              {lead.refCode && (
                                <span className="ms-1.5 text-[#FBBF24]">
                                  <LtrNumber variant="mono">?ref={lead.refCode}</LtrNumber>
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase shrink-0 ${STAGE_BADGE_MAP[lead.stage]}`}
                        >
                          {lead.stage}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4 text-xs">
              {!selectedLead ? (
                <p className="text-center text-[#94A3B8] py-12">
                  {isAr ? 'لا توجد طلبات مطابقة' : 'No matching leads'}
                </p>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-[#F8FAFC] truncate">
                        {selectedLead.venueName}
                      </h2>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5">
                        {selectedLead.industry} ·{' '}
                        <LtrNumber variant="mono" className="tabular-nums">
                          {selectedLead.branchesCount}
                        </LtrNumber>{' '}
                        {isAr ? 'فرع' : 'branch(es)'}
                      </p>
                    </div>
                    {selectedLead.brandColorHex && (
                      <div className="flex items-center gap-1.5 rounded-lg border border-[rgba(255,255,255,0.10)] bg-[#050914] px-2 py-1 shrink-0">
                        <span
                          className="h-3 w-3 rounded-full border border-[rgba(255,255,255,0.2)]"
                          style={{ backgroundColor: selectedLead.brandColorHex }}
                        />
                        <LtrNumber variant="mono" className="text-[11px] text-[#CBD5E1]">
                          {selectedLead.brandColorHex}
                        </LtrNumber>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-[rgba(255,255,255,0.07)] bg-[#050914]/70 p-3">
                    <div>
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'المصدر' : 'Source Page'}
                      </span>
                      <LtrNumber variant="mono" className="font-semibold text-[#7DD3FC]">
                        {selectedLead.sourcePage}
                      </LtrNumber>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'الباقة المختارة' : 'Selected Plan'}
                      </span>
                      <LtrNumber
                        variant="mono"
                        className={`font-semibold ${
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
                        {[selectedLead.utmSource, selectedLead.utmCampaign]
                          .filter(Boolean)
                          .join(' / ') || '—'}
                      </LtrNumber>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-[#94A3B8] block">
                      {isAr ? 'مرحلة التحويل (Pipeline Stage)' : 'Pipeline Stage'}
                    </span>
                    <Select
                      disabled={!canEdit}
                      value={selectedLead.stage}
                      onChange={(val) =>
                        void handleStageChange(selectedLead, val as WebsiteLeadStage)
                      }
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
                    <span className="text-[11px] font-semibold text-[#94A3B8] block">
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
                      className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-2 text-xs text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[rgba(255,255,255,0.08)]">
                    <a
                      href={`https://wa.me/${selectedLead.phone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp-solid inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>
                        {isAr ? 'واتساب' : 'WhatsApp'} (
                        <LtrNumber variant="mono">{selectedLead.phone}</LtrNumber>)
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>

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
                        className="btn-primary inline-flex items-center rounded-lg px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        {isAr ? 'حفظ الملاحظات' : 'Save Notes'}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {tab === 'waitlist' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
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
              <span className="text-[11px] font-semibold text-[#94A3B8] tabular-nums">
                {filteredWaitlist.length} / {waitlist.length}
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="h-3.5 w-3.5 text-[#64748B] absolute top-1/2 -translate-y-1/2 inset-s-3 pointer-events-none" />
              <input
                type="text"
                value={waitlistSearch}
                onChange={(e) => setWaitlistSearch(e.target.value)}
                placeholder={
                  isAr ? 'بحث بالمطعم أو الهاتف أو ?ref...' : 'Search venue, phone, ?ref...'
                }
                className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-8 pe-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
            </div>
          </div>

          {filteredWaitlist.length === 0 ? (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-xs text-[#94A3B8]">
              {isAr ? 'لا توجد طلبات مطابقة في قائمة الانتظار' : 'No matching waitlist entries'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredWaitlist.map((w) => (
                <div
                  key={w.id}
                  className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-[#F8FAFC] truncate">
                        {w.venueName}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                        {new Date(w.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <LtrNumber
                      variant="mono"
                      className="shrink-0 px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#7DD3FC] text-[11px] font-bold"
                    >
                      {w.moduleKey}
                    </LtrNumber>
                  </div>

                  <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914]/70 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'الهاتف' : 'Phone'}
                      </span>
                      <LtrNumber variant="mono" className="text-[#CBD5E1] tabular-nums">
                        {w.phone}
                      </LtrNumber>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#94A3B8]">
                        {isAr ? 'البريد' : 'Email'}
                      </span>
                      <span className="text-[#CBD5E1] truncate max-w-[180px]" dir="ltr">
                        {w.email}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#94A3B8]">?ref</span>
                      <LtrNumber variant="mono" className="text-[#94A3B8]">
                        {w.refCode ?? '—'}
                      </LtrNumber>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[rgba(255,255,255,0.07)]">
                    <a
                      href={`https://wa.me/${w.phone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp-solid inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>

                    <div className="w-36">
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
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LeadsCrmPage;
