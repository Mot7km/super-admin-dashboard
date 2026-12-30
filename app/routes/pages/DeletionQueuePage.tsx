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
import SpotlightCard from '../../../src/components/ui/SpotlightCard';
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
    const diffDays = Math.ceil((new Date(dueIso).getTime() - nowMs) / 86_400_000);
    return diffDays;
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

  return (
    <div className="space-y-6">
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
            text: `${requests.filter((r) => r.status === 'pending' || r.status === 'in_progress').length} ${isAr ? 'نشط' : 'open'}`,
            variant: 'warning',
            isLive: true,
          },
        ]}
      >
        <button
          type="button"
          onClick={handleExportAuditCsv}
          className="btn-secondary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isAr ? 'تصدير سجل الامتثال CSV' : 'Export Compliance CSV'}</span>
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-xs">
        <div className="lg:col-span-5 surface-card rounded-[20px] p-3.5 space-y-2">
          {requests.map((req) => {
            const daysLeft = getSlaDaysLeft(req.dueAt);
            return (
              <button
                key={req.id}
                type="button"
                onClick={() => setSelectedId(req.id)}
                className={`w-full text-start p-3 rounded-xl border transition cursor-pointer ${
                  selected?.id === req.id
                    ? 'border-[#38BDF8]/55 bg-[#106BA3]/14 ring-1 ring-[#38BDF8]/25'
                    : 'glass-obsidian-recessed hover:border-[rgba(255,255,255,0.18)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <LtrNumber variant="mono" className="font-bold text-[#7DD3FC]">
                    {req.requestCode}
                  </LtrNumber>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                      daysLeft < 0 ? 'text-[#FDA4AF]' : 'text-[#FBBF24]'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    <LtrNumber variant="mono">
                      {daysLeft >= 0 ? `${daysLeft}d left` : `${Math.abs(daysLeft)}d overdue`}
                    </LtrNumber>
                  </span>
                </div>
                <p className="font-bold text-[#F8FAFC] mt-1">{req.restaurantName}</p>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">
                  <LtrNumber variant="mono">{req.contact}</LtrNumber> · {req.channel} ·{' '}
                  <strong className="text-[#CBD5E1]">{req.status}</strong>
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7">
          <SpotlightCard variant="default">
            <div className="p-5 space-y-4">
              {!selected || !activeChecklist ? (
                <p className="text-center text-[#94A3B8] py-10">No deletion requests</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[rgba(255,255,255,0.08)] pb-3">
                    <div>
                      <LtrNumber variant="mono" className="text-[#7DD3FC] font-bold">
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
                    {CHECKLIST_LABELS.map((item) => (
                      <label
                        key={item.key}
                        className="glass-obsidian-recessed flex items-center gap-2.5 px-3.5 py-2.5 text-[#CBD5E1] cursor-pointer hover:border-[rgba(255,255,255,0.16)]"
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

                  {canManage && (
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
                      className="btn-primary min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isAr ? 'حفظ وتحديث الطلب' : 'Save Compliance State'}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
};

export default DeletionQueuePage;
