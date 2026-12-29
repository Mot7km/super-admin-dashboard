import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { superAdminApi } from '../../../src/api/superAdminApi';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/Toast';
import Select from '../../../src/components/ui/Select';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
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

  const [statusFilter, setStatusFilter] = useState<PaymentRequestStatus | 'all'>('pending_verification');
  const [search, setSearch] = useState('');
  const [requests, setRequests] = useState<ManualPaymentRequest[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('selected'));
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [applyFoundingDiscount, setApplyFoundingDiscount] = useState(false);
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState(REJECT_REASONS[0].ar);
  const [customRejectNote, setCustomRejectNote] = useState('');
  const [lastApprovedReq, setLastApprovedReq] = useState<ManualPaymentRequest | null>(null);
  const [busy, setBusy] = useState(false);

  const loadRequests = useCallback(async () => {
    const list = await superAdminApi.getPaymentRequests(statusFilter);
    setRequests(list);
    setSelectedId((prev) => {
      if (prev && list.some((r) => r.id === prev)) return prev;
      return list[0]?.id ?? null;
    });
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    superAdminApi.getPaymentRequests(statusFilter).then((list) => {
      if (!active) return;
      setRequests(list);
      setSelectedId((prev) => {
        if (prev && list.some((r) => r.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    });
    return () => {
      active = false;
    };
  }, [statusFilter]);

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
    setBusy(true);
    const updated = await superAdminApi.approvePaymentRequest(selected.id, {
      appliedDiscountPercent: applyFoundingDiscount ? 30 : 0,
      promoCode: applyFoundingDiscount ? 'FOUNDING30' : selected.promoCode,
      adminNote: `Approved via InstaPay (${computedAmount} EGP)`,
    });
    setBusy(false);
    setApproveModalOpen(false);
    if (updated) {
      setLastApprovedReq(updated);
      showToast(
        isAr ? `تم تفعيل باقة ${selected.businessName} بنجاح` : `Activated ${selected.businessName}`,
        'success'
      );
      await loadRequests();
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    const note = customRejectNote.trim() || rejectReason;
    setBusy(true);
    const updated = await superAdminApi.rejectPaymentRequest(selected.id, note);
    setBusy(false);
    setRejectModalOpen(false);
    setCustomRejectNote('');
    if (updated) {
      showToast(isAr ? 'تم رفض الطلب وإرسال السبب للتاجر' : 'Request rejected', 'info');
      await loadRequests();
    }
  };

  const canApprove = can('approve_payments');

  return (
    <div className="space-y-4">
      <PageHeader
        title={isAr ? 'مراجعة تحويلات InstaPay (01278988474)' : 'InstaPay Verification Queue (01278988474)'}
        subtitle={
          isAr
            ? 'مراجعة الإيصالات وتفعيل الاشتراكات خلال أقل من 20 ثانية'
            : 'Split-pane receipt review & instant subscription activation'
        }
        icon={CreditCard}
        iconVariant="emerald"
        badges={[
          {
            text: `${requests.filter((r) => r.status === 'pending_verification').length} ${isAr ? 'معلّق' : 'pending'}`,
            variant: 'warning',
            isLive: true,
          },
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
        <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-3 space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute top-2.5 inset-s-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث بالمطعم، الكود، المرجع...' : 'Search business, code, ref...'}
              className="w-full rounded-xl border border-border bg-background ps-9 pe-3 py-2 text-xs outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-2 max-h-[68dvh] overflow-y-auto pe-1">
            {filteredRequests.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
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
                    className={`w-full text-start p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                        : 'border-border/70 hover:bg-surface-subtle/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono font-bold text-primary">
                            {req.requestCode}
                          </span>
                          {isOverdue && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-bold">
                              {req.waitingMinutes}m!
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-foreground truncate mt-0.5">
                          {req.businessName}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {req.planId} · {req.billingCycle}
                        </p>
                      </div>
                      <div className="text-end shrink-0">
                        <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {req.expectedAmountEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                        </p>
                        <p className="text-[11px] text-muted-foreground inline-flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {req.waitingMinutes}m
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
        <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          {lastApprovedReq && (
            <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{isAr ? 'إرسال تأكيد واتساب للعميل' : 'Send WhatsApp Confirmation'}</span>
              </a>
            </div>
          )}

          {!selected ? (
            <div className="py-16 text-center text-xs text-muted-foreground">
              {isAr ? 'اختر طلباً من القائمة للمراجعة' : 'Select a request from the left queue to review'}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-border">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      #{selected.requestCode}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-surface-subtle text-foreground">
                      {selected.status}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-foreground mt-1">
                    {selected.businessName}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {selected.ownerName} · {selected.city}
                  </p>
                </div>

                <a
                  href={buildWhatsappLink(selected.ownerPhone, '')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span dir="ltr">{selected.ownerPhone}</span>
                </a>
              </div>

              {/* Payment Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl bg-surface-subtle/60 p-3 border border-border/60">
                  <span className="text-[11px] text-muted-foreground block">
                    {isAr ? 'الباقة' : 'Plan'}
                  </span>
                  <span className="font-bold text-foreground mt-0.5 block">
                    {selected.planId} ({selected.billingCycle})
                  </span>
                </div>
                <div className="rounded-xl bg-surface-subtle/60 p-3 border border-border/60">
                  <span className="text-[11px] text-muted-foreground block">
                    {isAr ? 'المبلغ المتوقع' : 'Expected Amount'}
                  </span>
                  <span className="font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block tabular-nums">
                    {computedAmount.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                  </span>
                </div>
                <div className="rounded-xl bg-surface-subtle/60 p-3 border border-border/60">
                  <span className="text-[11px] text-muted-foreground block">
                    {isAr ? 'مرجع المحوّل' : 'Sender Ref'}
                  </span>
                  <span className="font-mono font-bold text-foreground mt-0.5 block truncate">
                    {selected.senderReference}
                  </span>
                </div>
                <div className="rounded-xl bg-surface-subtle/60 p-3 border border-border/60">
                  <span className="text-[11px] text-muted-foreground block">
                    {isAr ? 'فروع إضافية' : 'Extra Branches'}
                  </span>
                  <span className="font-bold text-foreground mt-0.5 block">
                    +{selected.extraBranchesCount}
                  </span>
                </div>
              </div>

              {/* Signed Receipt Preview */}
              <div className="rounded-2xl border border-border bg-background p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {isAr ? 'معاينة الإيصال (Signed URL)' : 'Receipt Preview (Signed URL)'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
                      className="h-7 w-7 rounded-lg border border-border flex items-center justify-center hover:bg-surface-subtle cursor-pointer"
                      aria-label="Zoom out"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(2.2, z + 0.2))}
                      className="h-7 w-7 rounded-lg border border-border flex items-center justify-center hover:bg-surface-subtle cursor-pointer"
                      aria-label="Zoom in"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotation((r) => (r + 90) % 360)}
                      className="h-7 w-7 rounded-lg border border-border flex items-center justify-center hover:bg-surface-subtle cursor-pointer"
                      aria-label="Rotate"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <a
                      href={selected.receiptSignedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7 w-7 rounded-lg border border-border flex items-center justify-center hover:bg-surface-subtle"
                      aria-label="Open original"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
                <div className="h-72 overflow-auto flex items-center justify-center rounded-xl bg-surface-subtle/40 p-2">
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
                  <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyFoundingDiscount}
                      onChange={(e) => setApplyFoundingDiscount(e.target.checked)}
                      className="rounded border-border"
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
                      className="flex-1 min-w-44 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{isAr ? 'تفعيل الباقة الآن' : 'Approve & Activate'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectModalOpen(true)}
                      className="flex-1 min-w-36 inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>{isAr ? 'رفض الطلب' : 'Reject'}</span>
                    </button>
                  </div>
                </div>
              )}

              {selected.adminNote && (
                <div className="rounded-xl bg-surface-subtle/60 border border-border p-3 text-xs text-muted-foreground">
                  <strong className="text-foreground">{isAr ? 'ملاحظة المراجع: ' : 'Admin Note: '}</strong>
                  {selected.adminNote}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Approve Confirm Modal */}
      {approveModalOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-foreground">
              {isAr ? 'تأكيد تفعيل الاشتراك' : 'Confirm Subscription Activation'}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isAr
                ? `سيتم تفعيل باقة ${selected.planId} (${selected.billingCycle}) لمطعم "${selected.businessName}" بمبلغ ${computedAmount.toLocaleString()} ج.م وتحديث الصلاحيات فوراً.`
                : `Activate ${selected.planId} (${selected.billingCycle}) for "${selected.businessName}" at ${computedAmount.toLocaleString()} EGP and clear entitlement cache immediately.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApproveModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleApprove()}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                {isAr ? 'تأكيد التفعيل' : 'Confirm Activate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-foreground">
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
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReject()}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {isAr ? 'تأكيد الرفض' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsPage;
