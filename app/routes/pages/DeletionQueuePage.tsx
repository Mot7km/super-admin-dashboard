import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Download, ShieldAlert, Trash2 } from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchDeletionRequestsThunk,
  updateDeletionRequestThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type {
  DeletionChecklist,
  DeletionRequestItem,
  DeletionStatus,
} from '../../../src/types/superAdmin';

const CHECKLIST_LABELS: Array<{ key: keyof DeletionChecklist; ar: string; en: string }> = [
  { key: 'ownershipVerified', ar: 'التحقق من ملكية الحساب', en: 'Ownership verified' },
  { key: 'activeSubscriptionChecked', ar: 'مراجعة وإلغاء الاشتراك النشط', en: 'Active subscription checked' },
  { key: 'dbRecordsPurged', ar: 'حذف سجلات قاعدة البيانات نهائياً', en: 'DB records permanently purged' },
  { key: 'storageAssetsPurged', ar: 'حذف الصور والملفات من التخزين', en: 'Storage media assets purged' },
  { key: 'confirmationSent', ar: 'إرسال تأكيد الإتمام لصاحب المطعم', en: 'Completion confirmation sent' },
];

const DeletionQueuePage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canManage = can('manage_compliance');
  const dispatch = useAppDispatch();

  const [nowMs] = useState(() => Date.now());
  const requests = useAppSelector((state) => state.superAdmin.deletionRequests);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checklistDraft, setChecklistDraft] = useState<Record<string, DeletionChecklist>>({});
  const [statusDraft, setStatusDraft] = useState<Record<string, DeletionStatus>>({});

  useEffect(() => {
    void dispatch(fetchDeletionRequestsThunk());
  }, [dispatch]);

  const selected: DeletionRequestItem | null =
    requests.find((r) => r.id === selectedId) ?? requests[0] ?? null;

  const activeChecklist = selected
    ? checklistDraft[selected.id] ?? selected.checklist
    : null;
  const activeStatus = selected
    ? statusDraft[selected.id] ?? selected.status
    : 'pending';

  const getSlaDaysLeft = (dueIso: string) => {
    return Math.ceil((new Date(dueIso).getTime() - nowMs) / 86_400_000);
  };

  const handleExportAuditCsv = () => {
    const header = 'RequestCode,Restaurant,Contact,Channel,Status,SubmittedAt,DueAt,CompletedAt';
    const rows = requests.map(
      (r) =>
        `"${r.requestCode}","${r.restaurantName}","${r.contact}","${r.channel}","${r.status}","${r.submittedAt}","${r.dueAt}","${r.completedAt ?? ''}"`
    );
    const uri = encodeURI('data:text/csv;charset=utf-8,' + [header, ...rows].join('\n'));
    const link = document.createElement('a');
    link.href = uri;
    link.download = `mot7km_deletion_compliance_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(
      isAr ? 'تم تصدير سجل الامتثال لـ Google/Apple Review' : 'Exported store compliance CSV',
      'success'
    );
  };

  const openCount = requests.filter((r) => r.status === 'pending' || r.status === 'in_progress').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'طابور الامتثال وحذف الحسابات (/delete-account)' : 'Account Deletion Compliance Queue'}
        subtitle={
          isAr
            ? 'الالتزام بمهلة 7 أيام عمل لسياسات Google Play وApple App Store مع قائمة تحقق إلزامية قبل الإغلاق'
            : '7-business-day SLA deletion workflow with mandatory 5-step purge checklist & audit export'
        }
        icon={Trash2}
        iconVariant="amber"
        badges={[
          {
            text: `${openCount} ${isAr ? 'نشط' : 'open'}`,
            variant: 'warning',
            isLive: true,
          },
        ]}
        primaryAction={{
          label: isAr ? 'تصدير سجل الامتثال CSV' : 'Export Compliance CSV',
          icon: Download,
          onClick: handleExportAuditCsv,
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-xs">
        <div className="lg:col-span-5 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
          <div className="flex items-center justify-between pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#FBBF24]" />
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'طلبات الحذف' : 'Deletion Requests'}
              </h2>
            </div>
            <span className="text-[11px] text-[#94A3B8] tabular-nums">
              {requests.length} {isAr ? 'طلب' : 'total'}
            </span>
          </div>

          {requests.length === 0 ? (
            <p className="text-xs text-[#94A3B8] py-8 text-center">
              {isAr ? 'لا توجد طلبات حذف' : 'No deletion requests'}
            </p>
          ) : (
            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {requests.map((req) => {
                const daysLeft = getSlaDaysLeft(req.dueAt);
                const isSelected = selected?.id === req.id;
                return (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => setSelectedId(req.id)}
                    className={`w-full text-start py-2.5 px-2.5 -mx-2.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#106BA3]/20 border border-[#38BDF8]/40'
                        : 'hover:bg-[rgba(255,255,255,0.04)] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          daysLeft < 0
                            ? 'bg-[#F43F5E]'
                            : req.status === 'completed'
                              ? 'bg-[#14B8A6]'
                              : 'bg-[#FBBF24]'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <LtrNumber variant="mono" className="font-bold text-[#7DD3FC] tabular-nums">
                            {req.requestCode}
                          </LtrNumber>
                          <span className="font-semibold text-[#F8FAFC] truncate">
                            {req.restaurantName}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                          <LtrNumber variant="mono">{req.contact}</LtrNumber> · {req.channel} ·{' '}
                          <span className="text-[#CBD5E1] font-medium">{req.status}</span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums shrink-0 ${
                        daysLeft < 0 ? 'text-[#FDA4AF]' : 'text-[#FBBF24]'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      <LtrNumber variant="mono">
                        {daysLeft >= 0 ? `${daysLeft}d left` : `${Math.abs(daysLeft)}d overdue`}
                      </LtrNumber>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-4">
          {!selected || !activeChecklist ? (
            <p className="text-center text-[#94A3B8] py-10">
              {isAr ? 'اختر طلباً لعرض التفاصيل' : 'No deletion requests'}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[rgba(255,255,255,0.08)]">
                <div>
                  <LtrNumber variant="mono" className="text-[#7DD3FC] font-bold tabular-nums">
                    {selected.requestCode}
                  </LtrNumber>
                  <h2 className="text-base font-bold text-[#F8FAFC] mt-0.5">
                    {selected.restaurantName}
                  </h2>
                  <p className="text-[#94A3B8]">
                    <LtrNumber variant="mono">{selected.contact}</LtrNumber> · {selected.reasonCode}
                  </p>
                </div>
                <div className="w-44">
                  <Select
                    disabled={!canManage}
                    value={activeStatus}
                    onChange={(v) =>
                      setStatusDraft((p) => ({ ...p, [selected.id]: v as DeletionStatus }))
                    }
                    options={[
                      { value: 'pending', label: 'Pending' },
                      { value: 'in_progress', label: 'In Progress' },
                      { value: 'completed', label: 'Completed' },
                      { value: 'rejected', label: 'Rejected' },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-bold text-[#F8FAFC] flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-[#FBBF24]" />
                  <span>
                    {isAr
                      ? 'قائمة التحقق الإلزامية قبل إغلاق الطلب (5 خطوات)'
                      : 'Mandatory 5-Step Verification Before Completion'}
                  </span>
                </h3>
                <div className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#0B1226]/60 divide-y divide-[rgba(255,255,255,0.06)]">
                  {CHECKLIST_LABELS.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2.5 px-3 py-2.5 text-[#CBD5E1] cursor-pointer hover:bg-[rgba(255,255,255,0.04)] transition-colors"
                    >
                      <input
                        type="checkbox"
                        disabled={!canManage}
                        checked={activeChecklist[item.key]}
                        onChange={(e) =>
                          setChecklistDraft((p) => ({
                            ...p,
                            [selected.id]: {
                              ...activeChecklist,
                              [item.key]: e.target.checked,
                            },
                          }))
                        }
                        className="accent-[#14B8A6]"
                      />
                      <span className="font-medium">{isAr ? item.ar : item.en}</span>
                    </label>
                  ))}
                </div>
              </div>

              {canManage && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      const allChecked = Object.values(activeChecklist).every(Boolean);
                      if (activeStatus === 'completed' && !allChecked) {
                        showToast(
                          isAr
                            ? 'يجب إتمام جميع خطوات التحقق الـ 5 قبل وضع الحالة Completed'
                            : 'All 5 compliance verification checks must pass before completing',
                          'error'
                        );
                        return;
                      }
                      await dispatch(
                        updateDeletionRequestThunk({
                          id: selected.id,
                          status: activeStatus,
                          checklist: activeChecklist,
                        })
                      );
                      showToast(
                        isAr ? 'تم تحديث حالة طلب الحذف بنجاح' : 'Deletion request updated',
                        'success'
                      );
                    }}
                    className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isAr ? 'حفظ وتحديث الطلب' : 'Save Compliance State'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeletionQueuePage;
