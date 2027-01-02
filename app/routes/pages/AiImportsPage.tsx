import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Coins, Plus, RefreshCw, Search, Sparkles, Upload } from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchAiImportsThunk,
  grantAiQuotaThunk,
  submitWhiteGloveImportThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { AiImportJob, AiImportStatus } from '../../../src/types/superAdmin';

const AiImportsPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const dispatch = useAppDispatch();

  const [status, setStatus] = useState<AiImportStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const jobs = useAppSelector((state) => state.superAdmin.aiJobs);
  const [inspected, setInspected] = useState<AiImportJob | null>(null);
  const [whiteGloveTenantId, setWhiteGloveTenantId] = useState('ten-105');

  useEffect(() => {
    void dispatch(fetchAiImportsThunk(status));
  }, [dispatch, status]);

  const filteredJobs = jobs.filter((job) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      job.businessName.toLowerCase().includes(q) ||
      job.id.toLowerCase().includes(q) ||
      job.tenantId.toLowerCase().includes(q)
    );
  });

  const totalTokens = jobs.reduce((sum, j) => sum + j.tokensUsed, 0);
  const totalCostEgp = jobs.reduce((sum, j) => sum + j.estimatedCostEgp, 0);
  const failedCount = jobs.filter((j) => j.status === 'failed').length;

  return (
    <div className="space-y-4">
      <PageHeader
        title={isAr ? 'مراقب استيراد المنيو بالـ AI' : 'AI Menu Importer'}
        subtitle={
          isAr
            ? 'تابع محاولات استيراد المنيو، افحص سبب الفشل، امنح محاولات إضافية، أو ارفع منيو بالنيابة عن مطعم.'
            : 'Track menu AI import jobs, inspect failures, grant extra quota, or upload a menu for a restaurant.'
        }
        icon={Sparkles}
        iconVariant="amber"
      >
        {can('manage_ai') && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              dir="ltr"
              value={whiteGloveTenantId}
              onChange={(e) => setWhiteGloveTenantId(e.target.value)}
              placeholder="TenantId (ten-105)"
              className="w-32 rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-1.5 text-xs num-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
            />
            <button
              type="button"
              onClick={async () => {
                await dispatch(
                  submitWhiteGloveImportThunk({
                    tenantId: whiteGloveTenantId,
                    filesCount: 4,
                    refreshStatus: status,
                  })
                );
                showToast(
                  isAr ? 'تم رفع منيو بالنيابة بنجاح' : 'White-glove AI import queued',
                  'success'
                );
              }}
              className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{isAr ? 'رفع منيو بالنيابة' : 'White-Glove Import'}</span>
            </button>
          </div>
        )}
      </PageHeader>

      {/* 3 Dense Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'إجمالي التوكنز' : 'Total Tokens'}</span>
            <Sparkles className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {totalTokens.toLocaleString()}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#38BDF8]/15 text-[#7DD3FC] tabular-nums">
              {jobs.length} {isAr ? 'مهام' : 'jobs'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'التكلفة التقديرية' : 'Estimated Cost'}</span>
            <Coins className="h-4 w-4 text-[#5EEAD4]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {totalCostEgp.toFixed(2)}{' '}
              <span className="text-xs font-semibold text-[#94A3B8]">
                {isAr ? 'ج.م' : 'EGP'}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4]">
              AI API
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStatus(status === 'failed' ? 'all' : 'failed')}
          className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
            status === 'failed'
              ? 'border-[#F43F5E]/55 bg-[#070D1D]'
              : 'border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 hover:border-[#38BDF8]/45'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="font-medium">{isAr ? 'مهام فاشلة' : 'Failed Jobs'}</span>
            <AlertTriangle
              className={`h-4 w-4 ${failedCount > 0 ? 'text-[#F43F5E]' : 'text-[#5EEAD4]'}`}
            />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
              {failedCount}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                failedCount > 0
                  ? 'bg-[#F43F5E]/15 text-[#FDA4AF]'
                  : 'bg-[#14B8A6]/15 text-[#5EEAD4]'
              }`}
            >
              {failedCount > 0
                ? isAr
                  ? 'يتطلب فحص'
                  : 'Needs check'
                : isAr
                  ? 'سليم'
                  : 'Healthy'}
            </span>
          </div>
        </button>
      </div>

      {/* Status Filter & Search */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'processing', 'ready', 'committed', 'failed'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                status === s
                  ? 'bg-[#38BDF8]/15 text-[#7DD3FC] border-[#38BDF8]/50'
                  : 'bg-[#070D1D]/90 border-[rgba(255,255,255,0.09)] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[rgba(255,255,255,0.18)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#94A3B8] absolute top-2.5 inset-s-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'بحث بالمطعم أو رقم المهمة...' : 'Search tenant or job ID...'}
            className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] ps-9 pe-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
          />
        </div>
      </div>

      {/* AI Job Cards Grid */}
      {filteredJobs.length === 0 ? (
        <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-sm text-[#94A3B8]">
          {isAr ? 'لا توجد مهام مطابقة.' : 'No AI import jobs match the current filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredJobs.map((job) => (
            <div
              key={job.id}
              className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 transition-colors hover:border-[#38BDF8]/45 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/tenants/${job.tenantId}`}
                    className="text-sm font-bold text-[#F8FAFC] hover:text-[#7DD3FC] truncate block"
                  >
                    {job.businessName}
                  </Link>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">
                    <LtrNumber variant="mono">{job.id}</LtrNumber>
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                    job.status === 'failed'
                      ? 'bg-[#F43F5E]/15 text-[#FDA4AF]'
                      : job.status === 'committed'
                        ? 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                        : job.status === 'ready'
                          ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                          : 'bg-[rgba(255,255,255,0.06)] text-[#CBD5E1]'
                  }`}
                >
                  {job.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg border border-[rgba(255,255,255,0.06)] bg-[#050914] p-2.5 text-xs tabular-nums">
                <div>
                  <p className="text-[10px] text-[#64748B]">{isAr ? 'الصور' : 'Pages'}</p>
                  <LtrNumber variant="mono" className="font-semibold text-[#F8FAFC]">
                    {job.sourceImagesCount}
                  </LtrNumber>
                </div>
                <div>
                  <p className="text-[10px] text-[#64748B]">{isAr ? 'الأصناف' : 'Extracted'}</p>
                  <LtrNumber variant="mono" className="font-semibold text-[#F8FAFC]">
                    {job.extractedItemsCount}
                  </LtrNumber>
                </div>
                <div>
                  <p className="text-[10px] text-[#64748B]">{isAr ? 'التكلفة' : 'Cost'}</p>
                  <LtrNumber variant="mono" className="font-semibold text-[#5EEAD4]">
                    {job.estimatedCostEgp} EGP
                  </LtrNumber>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8] tabular-nums">
                <span>
                  <LtrNumber variant="mono">{job.tokensUsed.toLocaleString()}</LtrNumber>{' '}
                  {isAr ? 'توكن' : 'tokens'}
                </span>
                <LtrNumber variant="mono">{new Date(job.createdAt).toLocaleDateString()}</LtrNumber>
              </div>

              {job.errorMessage && (
                <div className="rounded-lg bg-[#F43F5E]/12 border border-[#F43F5E]/30 px-2.5 py-1.5 text-[11px] text-[#FDA4AF] line-clamp-2">
                  {job.errorMessage}
                </div>
              )}

              <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-[rgba(255,255,255,0.06)]">
                <button
                  type="button"
                  onClick={() => setInspected(job)}
                  className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="h-3 w-3 text-[#38BDF8]" />
                  <span>{isAr ? 'فحص' : 'Inspect'}</span>
                </button>
                {can('manage_ai') && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(
                          submitWhiteGloveImportThunk({
                            tenantId: job.tenantId,
                            filesCount: job.sourceImagesCount || 1,
                            refreshStatus: status,
                          })
                        );
                        showToast(
                          isAr ? 'تمت إعادة المحاولة' : 'Retry job queued',
                          'success'
                        );
                      }}
                      className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3 text-[#7DD3FC]" />
                      <span>{isAr ? 'إعادة' : 'Retry'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(
                          grantAiQuotaThunk({
                            tenantId: job.tenantId,
                            extraImports: 3,
                            reason: 'Failed job compensation',
                          })
                        );
                        showToast(isAr ? 'تم منح +3 محاولات' : 'Granted +3 AI imports', 'success');
                      }}
                      className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer tabular-nums"
                    >
                      <Plus className="h-3 w-3 text-[#5EEAD4]" />
                      <LtrNumber variant="mono">+3</LtrNumber>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Inspector Modal */}
      {inspected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040813]/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl border border-[rgba(255,255,255,0.12)] bg-[#070D1D] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                <LtrNumber variant="mono" className="text-[#7DD3FC]">
                  {inspected.id}
                </LtrNumber>{' '}
                — {inspected.businessName}
              </h3>
              <button
                type="button"
                onClick={() => setInspected(null)}
                className="btn-secondary px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
            {inspected.errorMessage && (
              <div className="rounded-lg bg-[#F43F5E]/12 border border-[#F43F5E]/30 p-3 text-xs text-[#FDA4AF]">
                {inspected.errorMessage}
              </div>
            )}
            <pre
              dir="ltr"
              className="max-h-64 overflow-auto rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] p-3 text-[11px] num-mono text-[#CBD5E1]"
            >
              {inspected.extractedPreviewJson || '// No extracted JSON preview'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiImportsPage;
