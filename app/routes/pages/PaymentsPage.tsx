import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  ImageOff,
  Maximize2,
  MessageCircle,
  RotateCcw,
  RotateCw,
  Search,
  Wallet,
  X,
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
  rejectPaymentThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import SpotlightCard from '../../../src/components/ui/SpotlightCard';
import type { ManualPaymentRequest, PaymentRequestStatus } from '../../../src/types/superAdmin';

const INSTAPAY_NUMBER = '01278988474';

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
  const busy = useAppSelector((state) => state.ui.globalLoading);

  const [statusFilter, setStatusFilter] = useState<PaymentRequestStatus | 'all'>(
    'pending_verification'
  );
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('selected'));
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [receiptError, setReceiptError] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approveNote, setApproveNote] = useState('');
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState(REJECT_REASONS[0].ar);
  const [customRejectNote, setCustomRejectNote] = useState('');
  const [lastApprovedReq, setLastApprovedReq] = useState<ManualPaymentRequest | null>(null);

  useEffect(() => {
    void dispatch(fetchPaymentRequestsThunk(statusFilter));
  }, [dispatch, statusFilter]);

  const pendingList = useMemo(
    () => requests.filter((r) => r.status === 'pending_verification'),
    [requests]
  );
  const pendingAmountEgp = useMemo(
    () => pendingList.reduce((sum, r) => sum + r.expectedAmountEgp, 0),
    [pendingList]
  );
  const overdueCount = useMemo(
    () => pendingList.filter((r) => r.waitingMinutes > 25).length,
    [pendingList]
  );
  const approvedList = useMemo(
    () => requests.filter((r) => r.status === 'approved'),
    [requests]
  );
  const approvedAmountEgp = useMemo(
    () => approvedList.reduce((sum, r) => sum + r.expectedAmountEgp, 0),
    [approvedList]
  );

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? requests
      : requests.filter(
          (r) =>
            r.businessName.toLowerCase().includes(q) ||
            r.requestCode.toLowerCase().includes(q) ||
            r.senderReference.toLowerCase().includes(q) ||
            r.ownerPhone.includes(q) ||
            r.ownerName.toLowerCase().includes(q)
        );
    // Prioritize longest-waiting pending requests first so SLA breaches stay on top
    return [...list].sort((a, b) => b.waitingMinutes - a.waitingMinutes);
  }, [requests, search]);

  const selected = useMemo(
    () => filteredRequests.find((r) => r.id === selectedId) ?? filteredRequests[0] ?? null,
    [filteredRequests, selectedId]
  );

  const handleSelect = (req: ManualPaymentRequest) => {
    setSelectedId(req.id);
    setZoom(1);
    setRotation(0);
    setReceiptError(false);
    setLastApprovedReq(null);
  };

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      showToast(isAr ? `تم نسخ ${value}` : `Copied ${value}`, 'info');
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  const buildWhatsappLink = (phone: string, text: string) => {
    const digits = phone.replace(/\D/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  };

  const handleApprove = async () => {
    if (!selected) return;
    const note =
      approveNote.trim() || `Approved via InstaPay (${selected.expectedAmountEgp} EGP)`;
    const result = await dispatch(
      approvePaymentThunk({
        id: selected.id,
        appliedDiscountPercent: 0,
        promoCode: selected.promoCode,
        adminNote: note,
        currentFilter: statusFilter,
      })
    );
    setApproveModalOpen(false);
    setApproveNote('');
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
    <div className="space-y-5">
      <PageHeader
        title={
          isAr
            ? `مراجعة تحويلات InstaPay (${INSTAPAY_NUMBER})`
            : `InstaPay Queue (${INSTAPAY_NUMBER})`
        }
        subtitle={
          isAr
            ? 'راجع صورة الإيصال، وتأكد من المبلغ، واضغط تفعيل أو رفض مع إرسال رسالة واتساب للعميل.'
            : 'Check the receipt image, verify the amount, and approve or reject the restaurant subscription.'
        }
        icon={CreditCard}
        iconVariant="emerald"
        badges={[
          {
            text: `${pendingList.length} ${isAr ? 'معلّق' : 'pending'}`,
            variant: pendingList.length > 0 ? 'warning' : 'success',
            isLive: pendingList.length > 0,
          },
          ...(overdueCount > 0
            ? [
                {
                  text: `${overdueCount} ${isAr ? 'تعدى 25 دقيقة' : 'overdue >25m'}`,
                  variant: 'destructive' as const,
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

      {/* Top Practical KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <TelemetryKpiCard
          title={isAr ? 'طلبات بانتظار المراجعة' : 'Pending Verification'}
          value={pendingList.length}
          subValue={`${pendingAmountEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          icon={Clock}
          variant="cyan"
          isActive={statusFilter === 'pending_verification'}
          onClick={() => setStatusFilter('pending_verification')}
        />
        <TelemetryKpiCard
          title={isAr ? 'طلبات متأخرة (+25 د)' : 'Overdue (> 25m)'}
          value={overdueCount}
          subValue={isAr ? 'وعد التفعيل 15–30 دقيقة' : 'Target SLA: 15–30 min'}
          icon={AlertTriangle}
          variant={overdueCount > 0 ? 'destructive' : 'success'}
        />
        <TelemetryKpiCard
          title={isAr ? 'طلبات مقبولة' : 'Approved Requests'}
          value={approvedList.length}
          subValue={`${approvedAmountEgp.toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
          icon={CheckCircle2}
          variant="success"
          isActive={statusFilter === 'approved'}
          onClick={() => setStatusFilter('approved')}
        />
        <TelemetryKpiCard
          title={isAr ? 'حساب InstaPay المستلم' : 'Receiving InstaPay'}
          value={INSTAPAY_NUMBER}
          subValue={copiedField === 'instapay' ? (isAr ? 'تم النسخ!' : 'Copied!') : (isAr ? 'اضغط للنسخ' : 'Click to copy')}
          icon={Wallet}
          variant="primary"
          onClick={() => void handleCopy('instapay', INSTAPAY_NUMBER)}
        />
      </div>

      {/* Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Pane: Queue List */}
        <div className="lg:col-span-5 surface-card rounded-[20px] p-3.5 space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-[#94A3B8] absolute top-3 inset-s-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr
                  ? 'بحث بالمطعم، الكود، المرجع، أو الموبايل...'
                  : 'Search business, code, ref, or phone...'
              }
              className="w-full min-h-[40px] rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] ps-9 pe-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="space-y-2 max-h-[68dvh] overflow-y-auto pe-1">
            {filteredRequests.length === 0 ? (
              <div className="py-12 text-center space-y-1.5">
                <CheckCircle2 className="h-7 w-7 text-[#34D399] mx-auto opacity-80" />
                <p className="text-xs font-semibold text-[#F8FAFC]">
                  {isAr ? 'لا توجد طلبات مطابقة' : 'No matching payment requests'}
                </p>
              </div>
            ) : (
              filteredRequests.map((req) => {
                const isSelected = selected?.id === req.id;
                const isOverdue =
                  req.status === 'pending_verification' && req.waitingMinutes > 25;
                const statusBadgeCls =
                  req.status === 'approved'
                    ? 'bg-[#34D399]/14 border-[#34D399]/30 text-[#34D399]'
                    : req.status === 'rejected'
                      ? 'bg-[#F43F5E]/14 border-[#F43F5E]/30 text-[#FDA4AF]'
                      : 'bg-[#38BDF8]/14 border-[#38BDF8]/30 text-[#7DD3FC]';

                return (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => handleSelect(req)}
                    className={`w-full text-start p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#38BDF8]/55 bg-[#106BA3]/14 ring-1 ring-[#38BDF8]/25'
                        : 'glass-obsidian-recessed hover:border-[rgba(255,255,255,0.18)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <LtrNumber
                            variant="mono"
                            className="text-[11px] font-bold text-[#7DD3FC]"
                          >
                            {req.requestCode}
                          </LtrNumber>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${statusBadgeCls}`}
                          >
                            {req.status === 'pending_verification'
                              ? isAr
                                ? 'معلّق'
                                : 'Pending'
                              : req.status === 'approved'
                                ? isAr
                                  ? 'مقبول'
                                  : 'Approved'
                                : isAr
                                  ? 'مرفوض'
                                  : 'Rejected'}
                          </span>
                          {req.promoCode && (
                            <span className="px-1.5 py-0.5 rounded bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.12)] text-[#CBD5E1] text-[10px] font-mono">
                              {req.promoCode}
                            </span>
                          )}
                          {isOverdue && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F43F5E]/15 border border-[#F43F5E]/30 text-[#FDA4AF] text-[10px] font-bold">
                              <LtrNumber variant="mono">{req.waitingMinutes}m!</LtrNumber>
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-[#F8FAFC] truncate mt-1.5">
                          {req.businessName}
                        </p>
                        <p className="text-[11px] text-[#94A3B8] mt-0.5">
                          {req.planId} · {req.billingCycle} · {req.senderReference}
                        </p>
                      </div>
                      <div className="text-end shrink-0">
                        <p className="text-xs font-black text-[#5EEAD4]">
                          <LtrNumber variant="display">
                            {req.expectedAmountEgp.toLocaleString()}
                          </LtrNumber>{' '}
                          {isAr ? 'ج.م' : 'EGP'}
                        </p>
                        <p className="text-[11px] text-[#94A3B8] inline-flex items-center gap-1 mt-1">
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
          <SpotlightCard variant="sky">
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
                    <span>
                      {isAr ? 'إرسال تأكيد واتساب للعميل' : 'Send WhatsApp Confirmation'}
                    </span>
                  </a>
                </div>
              )}

              {!selected ? (
                <div className="py-16 text-center text-xs text-[#94A3B8]">
                  {isAr
                    ? 'اختر طلباً من القائمة للمراجعة'
                    : 'Select a request from the left queue to review'}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                    <div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy('code', selected.requestCode)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#7DD3FC] hover:underline cursor-pointer"
                          title={isAr ? 'نسخ كود الطلب' : 'Copy request code'}
                        >
                          <LtrNumber variant="mono">#{selected.requestCode}</LtrNumber>
                          {copiedField === 'code' ? (
                            <Check className="h-3 w-3 text-[#34D399]" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-70" />
                          )}
                        </button>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.10)] text-[#CBD5E1]">
                          {selected.status}
                        </span>
                      </div>
                      <Link
                        to={`/tenants/${selected.tenantId}`}
                        className="mt-1 inline-flex items-center gap-1.5 text-base font-bold text-[#F8FAFC] hover:text-[#7DD3FC] transition-colors"
                      >
                        <span>{selected.businessName}</span>
                        <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                      </Link>
                      <p className="text-xs text-[#94A3B8]">
                        {selected.ownerName} · {selected.city}
                      </p>
                    </div>

                    <a
                      href={buildWhatsappLink(
                        selected.ownerPhone,
                        isAr
                          ? `أهلاً بك أستاذ ${selected.ownerName} من فريق Mot7km بخصوص طلب تفعيل باقة ${selected.businessName} (#${selected.requestCode}).`
                          : `Hello ${selected.ownerName} from Mot7km regarding your subscription request for ${selected.businessName} (#${selected.requestCode}).`
                      )}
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
                    <div className="glass-obsidian-recessed rounded-xl p-3">
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'الباقة' : 'Plan'}
                      </span>
                      <span className="font-bold text-[#F8FAFC] mt-0.5 block">
                        {selected.planId} ({selected.billingCycle})
                      </span>
                    </div>
                    <div className="glass-obsidian-recessed rounded-xl p-3">
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'المبلغ المطلوب' : 'Expected Amount'}
                      </span>
                      <span className="font-black text-[#5EEAD4] mt-0.5 block">
                        <LtrNumber variant="display">
                          {selected.expectedAmountEgp.toLocaleString()}
                        </LtrNumber>{' '}
                        {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy('sender', selected.senderReference)}
                      className="glass-obsidian-recessed rounded-xl p-3 text-start hover:border-[#38BDF8]/40 border border-transparent transition-colors cursor-pointer"
                      title={isAr ? 'نسخ مرجع التحويل' : 'Copy sender reference'}
                    >
                      <span className="text-[11px] text-[#94A3B8] flex items-center justify-between">
                        <span>{isAr ? 'مرجع المحوّل' : 'Sender Ref'}</span>
                        {copiedField === 'sender' ? (
                          <Check className="h-3 w-3 text-[#34D399]" />
                        ) : (
                          <Copy className="h-3 w-3 opacity-60" />
                        )}
                      </span>
                      <LtrNumber
                        variant="mono"
                        className="font-bold text-[#F8FAFC] mt-0.5 block truncate"
                      >
                        {selected.senderReference}
                      </LtrNumber>
                    </button>
                    <div className="glass-obsidian-recessed rounded-xl p-3">
                      <span className="text-[11px] text-[#94A3B8] block">
                        {isAr ? 'فروع إضافية / كود' : 'Branches / Promo'}
                      </span>
                      <span className="font-bold text-[#F8FAFC] mt-0.5 block truncate">
                        +{selected.extraBranchesCount}
                        {selected.promoCode ? ` · ${selected.promoCode}` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Signed Receipt Preview */}
                  <div className="glass-obsidian-recessed rounded-xl p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-[#94A3B8]">
                          {isAr ? 'معاينة الإيصال' : 'Receipt Preview'}
                        </span>
                        <LtrNumber
                          variant="mono"
                          className="px-1.5 py-0.5 rounded bg-[rgba(255,255,255,0.06)] text-[10px] font-bold text-[#7DD3FC]"
                        >
                          {Math.round(zoom * 100)}%
                        </LtrNumber>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                          className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                          aria-label="Zoom out"
                        >
                          <ZoomOut className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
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
                        <button
                          type="button"
                          onClick={() => {
                            setZoom(1);
                            setRotation(0);
                          }}
                          className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                          aria-label="Reset view"
                          title={isAr ? 'إعادة ضبط العرض' : 'Reset view'}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setLightboxOpen(true)}
                          className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                          aria-label="Fullscreen preview"
                          title={isAr ? 'تكبير ملء الشاشة' : 'Fullscreen preview'}
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>
                        <a
                          href={selected.receiptSignedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center"
                          aria-label="Open original"
                          title={isAr ? 'فتح في تبويب جديد' : 'Open in new tab'}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>

                    <div className="h-[440px] overflow-auto rounded-xl bg-[#040813] border border-[rgba(255,255,255,0.06)] p-3 flex items-start justify-center">
                      {receiptError ? (
                        <div className="my-auto text-center space-y-2.5 p-6">
                          <ImageOff className="h-8 w-8 text-[#FDA4AF] mx-auto opacity-80" />
                          <p className="text-xs font-semibold text-[#F8FAFC]">
                            {isAr
                              ? 'تعذر تحميل صورة الإيصال أو انتهت صلاحية الرابط'
                              : 'Could not load receipt image (Signed URL may have expired)'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setReceiptError(false);
                              void dispatch(fetchPaymentRequestsThunk(statusFilter));
                            }}
                            className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>{isAr ? 'إعادة التحميل' : 'Refresh URL'}</span>
                          </button>
                        </div>
                      ) : (
                        <img
                          src={selected.receiptSignedUrl}
                          alt={`InstaPay receipt ${selected.requestCode}`}
                          onError={() => setReceiptError(true)}
                          onClick={() => setLightboxOpen(true)}
                          className={`transition-all duration-150 cursor-zoom-in rounded-lg ${
                            zoom <= 1 ? 'max-h-full max-w-full object-contain my-auto' : 'max-w-none'
                          }`}
                          style={{
                            width: zoom > 1 ? `${Math.round(zoom * 100)}%` : undefined,
                            transform: rotation !== 0 ? `rotate(${rotation}deg)` : undefined,
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Practical Actions */}
                  {selected.status === 'pending_verification' && canApprove && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setApproveModalOpen(true)}
                        className="btn-primary flex-1 min-w-44 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer"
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
                  )}

                  {selected.adminNote && (
                    <div className="glass-obsidian-recessed rounded-xl p-3 text-xs text-[#CBD5E1]">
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
          <div className="w-full max-w-md rounded-[22px] glass-bezel-sky">
            <div className="glass-obsidian rounded-[20.5px] p-5 space-y-4">
              <h3 className="text-base font-bold text-[#F8FAFC]">
                {isAr ? 'تأكيد تفعيل الاشتراك' : 'Confirm Subscription Activation'}
              </h3>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                {isAr
                  ? `سيتم تفعيل باقة ${selected.planId} (${selected.billingCycle}) لمطعم "${selected.businessName}" بمبلغ ${selected.expectedAmountEgp.toLocaleString()} ج.م وتحديث الصلاحيات فوراً.`
                  : `Activate ${selected.planId} (${selected.billingCycle}) for "${selected.businessName}" at ${selected.expectedAmountEgp.toLocaleString()} EGP and clear entitlement cache immediately.`}
              </p>
              <input
                type="text"
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                placeholder={
                  isAr
                    ? 'ملاحظة اختيارية (مثلاً: مرجع InstaPay مطابق)...'
                    : 'Optional note (e.g. InstaPay ref verified)...'
                }
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
              />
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
                  className="btn-primary min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-45 cursor-pointer"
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
                placeholder={
                  isAr ? 'أو اكتب سبباً مخصصاً (اختياري)...' : 'Or enter custom note (optional)...'
                }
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
      {/* Fullscreen Receipt Lightbox */}
      {lightboxOpen && selected && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#040813]/92 backdrop-blur-md p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="flex items-center justify-between gap-3 pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-xs">
              <LtrNumber variant="mono" className="font-bold text-[#7DD3FC]">
                #{selected.requestCode}
              </LtrNumber>
              <span className="font-bold text-[#F8FAFC]">{selected.businessName}</span>
              <span className="text-[#5EEAD4] font-black">
                <LtrNumber variant="display">
                  {selected.expectedAmountEgp.toLocaleString()}
                </LtrNumber>{' '}
                {isAr ? 'ج.م' : 'EGP'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                className="btn-secondary h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
                className="btn-secondary h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="btn-secondary h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Rotate"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="btn-secondary h-9 w-9 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div
            className="flex-1 overflow-auto flex items-start justify-center rounded-2xl border border-[rgba(255,255,255,0.08)] bg-[#060B18] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selected.receiptSignedUrl}
              alt={`InstaPay receipt ${selected.requestCode}`}
              className={`rounded-lg ${
                zoom <= 1 ? 'max-h-full max-w-full object-contain my-auto' : 'max-w-none'
              }`}
              style={{
                width: zoom > 1 ? `${Math.round(zoom * 100)}%` : undefined,
                transform: rotation !== 0 ? `rotate(${rotation}deg)` : undefined,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsPage;
