import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  MessageCircle,
  RotateCw,
  Search,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  approvePaymentThunk,
  fetchPaymentRequestsThunk,
  fetchPricingCmsThunk,
  rejectPaymentThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import SpotlightCard from '../../../src/components/ui/SpotlightCard';
import type { ManualPaymentRequest, PaymentRequestStatus } from '../../../src/types/superAdmin';

const REJECT_REASONS = [
  { ar: 'التحويل لم يصل بعد على 01278988474', en: 'Transfer not received yet on 01278988474' },
  { ar: 'المبلغ المحول غير مطابق لقيمة الباقة', en: 'Transferred amount does not match plan total' },
  { ar: 'صورة الإيصال غير واضحة أو ناقصة', en: 'Receipt image is unclear or incomplete' },
];

const PaymentsPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const dispatch = useAppDispatch();
  const requests = useAppSelector((state) => state.superAdmin.paymentRequests);
  const cohortCampaign = useAppSelector((state) => state.superAdmin.cohortCampaign);
  const busy = useAppSelector((state) => state.ui.globalLoading);

  const [statusFilter, setStatusFilter] = useState<PaymentRequestStatus | 'all'>('pending_verification');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('selected'));
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [applyFoundingDiscount, setApplyFoundingDiscount] = useState(false);
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState(REJECT_REASONS[0].ar);
  const [customRejectNote, setCustomRejectNote] = useState('');
  const [lastApprovedReq, setLastApprovedReq] = useState<ManualPaymentRequest | null>(null);

  useEffect(() => {
    void dispatch(fetchPaymentRequestsThunk(statusFilter));
    void dispatch(fetchPricingCmsThunk());
  }, [dispatch, statusFilter]);

  const filteredRequests = useMemo(() => {
    if (!search.trim()) return requests;
    const q = search.trim().toLowerCase();
    return requests.filter(
      (r) =>
        r.businessName.toLowerCase().includes(q) ||
        r.requestCode.toLowerCase().includes(q) ||
        r.senderReference.toLowerCase().includes(q) ||
        r.ownerPhone.includes(q)
    );
  }, [requests, search]);

  const selected = useMemo(
    () => filteredRequests.find((r) => r.id === selectedId) ?? filteredRequests[0] ?? null,
    [filteredRequests, selectedId]
  );

  const computedAmount = useMemo(() => {
    if (!selected) return 0;
    return applyFoundingDiscount
      ? Math.round(selected.expectedAmountEgp * 0.7)
      : selected.expectedAmountEgp;
  }, [selected, applyFoundingDiscount]);

  const handleSelect = (req: ManualPaymentRequest) => {
    setSelectedId(req.id);
    setZoom(1);
    setRotation(0);
    setApplyFoundingDiscount(req.isFoundingMemberEligible && req.promoCode === 'FOUNDING30');
    setLastApprovedReq(null);
  };

  const buildWhatsappLink = (phone: string, text: string) => {
    const digits = phone.replace(/\D/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  };

  const handleApprove = async () => {
    if (!selected) return;
    const result = await dispatch(
      approvePaymentThunk({
        id: selected.id,
        appliedDiscountPercent: applyFoundingDiscount ? 30 : 0,
        promoCode: applyFoundingDiscount ? 'FOUNDING30' : selected.promoCode,
        adminNote: `Approved via InstaPay (${computedAmount} EGP)`,
        currentFilter: statusFilter,
      })
    );
    setApproveModalOpen(false);
    if (approvePaymentThunk.fulfilled.match(result) && result.payload) {
      setLastApprovedReq(result.payload);
      showToast(
        isAr ? `تم تفعيل باقة ${selected.businessName} بنجاح` : `Activated ${selected.businessName}`,
        'success'
      );
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    const note = customRejectNote.trim() || rejectReason;
    const result = await dispatch(
      rejectPaymentThunk({
        id: selected.id,
        adminNote: note,
        currentFilter: statusFilter,
      })
    );
    setRejectModalOpen(false);
    setCustomRejectNote('');
    if (rejectPaymentThunk.fulfilled.match(result) && result.payload) {
      showToast(isAr ? 'تم رفض الطلب وإرسال السبب للتاجر' : 'Request rejected', 'info');
    }
  };

  const canApprove = can('approve_payments');

  return (
    <div className="space-y-4">
      <PageHeader
        title={isAr ? 'مراجعة تحويلات InstaPay (01278988474)' : 'InstaPay Queue (01278988474)'}
        subtitle={
          isAr
            ? 'راجع صورة الإيصال، وتأكد من المبلغ، واضغط تفعيل أو رفض مع إرسال رسالة واتساب للعميل.'
            : 'Check the receipt image, verify the amount, and approve or reject the restaurant subscription.'
        }
        icon={CreditCard}
        iconVariant="emerald"
        badges={[
          {
            text: `${requests.filter((r) => r.status === 'pending_verification').length} ${isAr ? 'معلّق' : 'pending'}`,
            variant: 'warning',
            isLive: true,
          },
          ...(cohortCampaign
            ? [
                {
                  text: `Founding 30: ${cohortCampaign.claimedSpots}/${cohortCampaign.maxSpots}`,
                  variant: cohortCampaign.isActive ? ('gold' as const) : ('primary' as const),
                },
              ]
            : []),
        ]}
      >
        <SegmentedControl
          selectedValue={statusFilter}
          onChange={(val) => setStatusFilter(val)}
          options={[
            { value: 'pending_verification', label: isAr ? 'معلّق' : 'Pending' },
            { value: 'approved', label: isAr ? 'مقبول' : 'Approved' },
            { value: 'rejected', label: isAr ? 'مرفوض' : 'Rejected' },
            { value: 'all', label: isAr ? 'الكل' : 'All' },
          ]}
        />
      </PageHeader>

      {/* Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Pane: Queue List */}
        <div className="lg:col-span-5 surface-card rounded-[20px] p-3.5 space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-[#94A3B8] absolute top-3 inset-s-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث بالمطعم، الكود، المرجع...' : 'Search business, code, ref...'}
              className="w-full min-h-[40px] rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] ps-9 pe-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="space-y-2 max-h-[68dvh] overflow-y-auto pe-1">
            {filteredRequests.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#94A3B8]">
                {isAr ? 'لا توجد طلبات مطابقة' : 'No matching payment requests'}
              </p>
            ) : (
              filteredRequests.map((req) => {
                const isSelected = selected?.id === req.id;
                const isOverdue = req.status === 'pending_verification' && req.waitingMinutes > 25;
                return (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => handleSelect(req)}
                    className={`w-full text-start p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#38BDF8]/55 bg-[#106BA3]/14 ring-1 ring-[#38BDF8]/25'
                        : 'glass-obsidian-recessed hover:border-[rgba(255,255,255,0.18)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <LtrNumber variant="mono" className="text-[11px] font-bold text-[#7DD3FC]">
                            {req.requestCode}
                          </LtrNumber>
                          {req.isFoundingMemberEligible && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F3D98B]/14 border border-[#D4AF37]/40 text-[#F3D98B] text-[10px] font-bold">
                              Founding 30
                            </span>
                          )}
                          {isOverdue && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F43F5E]/15 border border-[#F43F5E]/30 text-[#FDA4AF] text-[10px] font-bold">
                              <LtrNumber variant="mono">{req.waitingMinutes}m!</LtrNumber>
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-[#F8FAFC] truncate mt-1">
                          {req.businessName}
                        </p>
                        <p className="text-[11px] text-[#94A3B8] mt-0.5">
                          {req.planId} · {req.billingCycle}
                        </p>
                      </div>
                      <div className="text-end shrink-0">
                        <p className="text-xs font-black text-[#5EEAD4]">
                          <LtrNumber variant="display">
                            {req.expectedAmountEgp.toLocaleString()}
                          </LtrNumber>{' '}
                          {isAr ? 'ج.م' : 'EGP'}
                        </p>
                        <p className="text-[11px] text-[#94A3B8] inline-flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          <LtrNumber variant="mono">{req.waitingMinutes}m</LtrNumber>
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Receipt & Action Panel */}
        <div className="lg:col-span-7">
          <SpotlightCard variant={applyFoundingDiscount ? 'gold' : 'default'}>
            <div className="p-4 sm:p-5">
              {lastApprovedReq && (
                <div className="mb-4 rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10 p-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#5EEAD4]">
                    {isAr
                      ? `تم تفعيل ${lastApprovedReq.businessName} بنجاح!`
                      : `${lastApprovedReq.businessName} activated!`}
                  </p>
                  <a
                    href={buildWhatsappLink(
                      lastApprovedReq.ownerPhone,
                      isAr
                        ? `أهلاً بك في Mot7km! تم تأكيد تحويل InstaPay وتفعيل باقة ${lastApprovedReq.planId} لمطعم ${lastApprovedReq.businessName} بنجاح.`
                        : `Welcome to Mot7km! Your InstaPay transfer for ${lastApprovedReq.businessName} (${lastApprovedReq.planId}) has been approved & activated.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp-solid inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{isAr ? 'إرسال تأكيد واتساب للعميل' : 'Send WhatsApp Confirmation'}</span>
                  </a>
                </div>
              )}

              {!selected ? (
                <div className="py-16 text-center text-xs text-[#94A3B8]">
                  {isAr ? 'اختر طلباً من القائمة للمراجعة' : 'Select a request from the left queue to review'}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                    <div>
                      <div className="flex items-center gap-2">
                        <LtrNumber variant="mono" className="text-xs font-bold text-[#7DD3FC]">
                          #{selected.requestCode}
                        </LtrNumber>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.10)] text-[#CBD5E1]">
                          {selected.status}
                        </span>
                      </div>
                      <h2 className="text-base font-bold text-[#F8FAFC] mt-1">
                        {selected.businessName}
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        {selected.ownerName} · {selected.city}
                      </p>
                    </div>

                    <a
                      href={buildWhatsappLink(selected.ownerPhone, '')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp-solid inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <LtrNumber variant="mono">{selected.ownerPhone}</LtrNumber>
                    </a>
                  </div>

                  {/* Payment Metadata Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="glass-obsidian-recessed p-3">
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'الباقة' : 'Plan'}
                      </span>
                      <span className="font-bold text-[#F8FAFC] mt-0.5 block">
                        {selected.planId} ({selected.billingCycle})
                      </span>
                    </div>
                    <div className="glass-obsidian-recessed p-3">
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'المبلغ المتوقع' : 'Expected Amount'}
                      </span>
                      <span
                        className={`font-black mt-0.5 block ${
                          applyFoundingDiscount ? 'text-[#F3D98B]' : 'text-[#5EEAD4]'
                        }`}
                      >
                        <LtrNumber variant="display">{computedAmount.toLocaleString()}</LtrNumber>{' '}
                        {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                    <div className="glass-obsidian-recessed p-3">
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'مرجع المحوّل' : 'Sender Ref'}
                      </span>
                      <LtrNumber
                        variant="mono"
                        className="font-bold text-[#F8FAFC] mt-0.5 block truncate"
                      >
                        {selected.senderReference}
                      </LtrNumber>
                    </div>
                    <div className="glass-obsidian-recessed p-3">
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'فروع إضافية' : 'Extra Branches'}
                      </span>
                      <LtrNumber variant="mono" className="font-bold text-[#F8FAFC] mt-0.5 block">
                        +{selected.extraBranchesCount}
                      </LtrNumber>
                    </div>
                  </div>

                  {/* Signed Receipt Preview */}
                  <div className="glass-obsidian-recessed p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-semibold text-[#94A3B8]">
                        {isAr ? 'معاينة الإيصال (Signed URL)' : 'Receipt Preview (Signed URL)'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
                          className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                          aria-label="Zoom out"
                        >
                          <ZoomOut className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setZoom((z) => Math.min(2.2, z + 0.2))}
                          className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                          aria-label="Zoom in"
                        >
                          <ZoomIn className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRotation((r) => (r + 90) % 360)}
                          className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                          aria-label="Rotate"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>
                        <a
                          href={selected.receiptSignedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center"
                          aria-label="Open original"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                    <div className="h-72 overflow-auto flex items-center justify-center rounded-xl bg-[#040813] border border-[rgba(255,255,255,0.06)] p-2">
                      <img
                        src={selected.receiptSignedUrl}
                        alt="InstaPay receipt"
                        className="max-h-full object-contain transition-transform duration-150"
                        style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
                      />
                    </div>
                  </div>

                  {/* Founding Discount + Actions */}
                  {selected.status === 'pending_verification' && canApprove && (
                    <div className="space-y-3 pt-1">
                      <label className="flex items-center gap-2 text-xs font-semibold text-[#F3D98B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={applyFoundingDiscount}
                          onChange={(e) => setApplyFoundingDiscount(e.target.checked)}
                          className="rounded border-[#D4AF37]/50 accent-[#D4AF37]"
                        />
                        <span>
                          {isAr
                            ? 'تطبيق خصم Founding Member (30% — FOUNDING30)'
                            : 'Apply Founding Member 30% discount (FOUNDING30)'}
                        </span>
                      </label>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => setApproveModalOpen(true)}
                          className={`flex-1 min-w-44 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
                            applyFoundingDiscount ? 'btn-vip-gold' : 'btn-primary'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>{isAr ? 'تفعيل الباقة الآن' : 'Approve & Activate'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectModalOpen(true)}
                          className="btn-danger flex-1 min-w-36 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>{isAr ? 'رفض الطلب' : 'Reject'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {selected.adminNote && (
                    <div className="glass-obsidian-recessed p-3 text-xs text-[#CBD5E1]">
                      <strong className="text-[#F8FAFC]">
                        {isAr ? 'ملاحظة المراجع: ' : 'Admin Note: '}
                      </strong>
                      {selected.adminNote}
                    </div>
                  )}
                </div>
              )}
            </div>
          </SpotlightCard>
        </div>
      </div>

      {/* Approve Confirm Modal */}
      {approveModalOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040813]/80 backdrop-blur-md p-4">
          <div
            className={`w-full max-w-md rounded-[22px] ${
              applyFoundingDiscount ? 'glass-bezel-gold' : 'glass-bezel-sky'
            }`}
          >
            <div className="glass-obsidian rounded-[20.5px] p-5 space-y-4">
              <h3 className="text-base font-bold text-[#F8FAFC]">
                {isAr ? 'تأكيد تفعيل الاشتراك' : 'Confirm Subscription Activation'}
              </h3>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                {isAr
                  ? `سيتم تفعيل باقة ${selected.planId} (${selected.billingCycle}) لمطعم "${selected.businessName}" بمبلغ ${computedAmount.toLocaleString()} ج.م وتحديث الصلاحيات فوراً.`
                  : `Activate ${selected.planId} (${selected.billingCycle}) for "${selected.businessName}" at ${computedAmount.toLocaleString()} EGP and clear entitlement cache immediately.`}
                {applyFoundingDiscount && cohortCampaign && (
                  <span className="block mt-2 font-semibold text-[#F3D98B]">
                    {isAr
                      ? `سيتم خصم مقعد واحد تلقائياً من حملة Founding 30 (${cohortCampaign.claimedSpots}/${cohortCampaign.maxSpots} حالياً).`
                      : `Will automatically claim 1 Founding 30 spot (currently ${cohortCampaign.claimedSpots}/${cohortCampaign.maxSpots}).`}
                  </span>
                )}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setApproveModalOpen(false)}
                  className="btn-secondary min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleApprove()}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-45 cursor-pointer ${
                    applyFoundingDiscount ? 'btn-vip-gold' : 'btn-primary'
                  }`}
                >
                  {isAr ? 'تأكيد التفعيل' : 'Confirm Activate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040813]/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-[22px] glass-bezel">
            <div className="glass-obsidian rounded-[21px] p-5 space-y-4">
              <h3 className="text-base font-bold text-[#F8FAFC]">
                {isAr ? 'سبب رفض الطلب' : 'Rejection Reason'}
              </h3>
              <Select
                value={rejectReason}
                onChange={(val) => setRejectReason(val)}
                options={REJECT_REASONS.map((r) => ({
                  value: isAr ? r.ar : r.en,
                  label: isAr ? r.ar : r.en,
                }))}
              />
              <textarea
                rows={2}
                value={customRejectNote}
                onChange={(e) => setCustomRejectNote(e.target.value)}
                placeholder={isAr ? 'أو اكتب سبباً مخصصاً (اختياري)...' : 'Or enter custom note (optional)...'}
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="btn-secondary min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleReject()}
                  className="btn-danger min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-45 cursor-pointer"
                >
                  {isAr ? 'تأكيد الرفض' : 'Confirm Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsPage;
