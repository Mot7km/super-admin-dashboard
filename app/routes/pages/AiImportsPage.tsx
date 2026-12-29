import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Sparkles, Upload } from 'lucide-react';
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { superAdminApi } from '../../../src/api/superAdminApi';
import { useToast } from '../../../src/components/common/Toast';
import type { AiImportJob, AiImportStatus } from '../../../src/types/superAdmin';

const AiImportsPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();

  const [status, setStatus] = useState<AiImportStatus | 'all'>('all');
  const [jobs, setJobs] = useState<AiImportJob[]>([]);
  const [inspected, setInspected] = useState<AiImportJob | null>(null);
  const [whiteGloveTenantId, setWhiteGloveTenantId] = useState('ten-105');

  const loadJobs = useCallback(async () => {
    const list = await superAdminApi.getAiImports(status);
    setJobs(list);
  }, [status]);

  useEffect(() => {
    let active = true;
    superAdminApi.getAiImports(status).then((list) => {
      if (active) setJobs(list);
    });
    return () => {
      active = false;
    };
  }, [status]);

  const totalTokens = jobs.reduce((sum, j) => sum + j.tokensUsed, 0);
  const totalCostEgp = jobs.reduce((sum, j) => sum + j.estimatedCostEgp, 0);
  const failedCount = jobs.filter((j) => j.status === 'failed').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            {isAr ? 'مراقب الذكاء الاصطناعي (AI Menu Importer)' : 'AI Menu Importer Monitor'}
          </h1>
          <p className="text-xs text-muted-foreground">
            {isAr
              ? 'مراقبة التوكنز والتكلفة، فحص الصور الفاشلة، ورفع المنيو بالنيابة'
              : 'Unit economics guard, failed-job inspection, and White-Glove imports'}
          </p>
        </div>

        {can('manage_ai') && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={whiteGloveTenantId}
              onChange={(e) => setWhiteGloveTenantId(e.target.value)}
              placeholder="TenantId (ten-105)"
              className="w-32 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-mono"
            />
            <button
              type="button"
              onClick={async () => {
                await superAdminApi.submitWhiteGloveImport(whiteGloveTenantId, 4);
                showToast(
                  isAr ? 'تم رفع منيو بالنيابة بنجاح' : 'White-glove AI import queued',
                  'success'
                );
                await loadJobs();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary text-primary-foreground px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{isAr ? 'رفع منيو بالنيابة' : 'White-Glove Import'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Cost & Unit Economics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <span className="text-xs text-muted-foreground">{isAr ? 'إجمالي التوكنز' : 'Total Tokens'}</span>
          <p className="text-2xl font-black mt-1 tabular-nums">{totalTokens.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <span className="text-xs text-muted-foreground">{isAr ? 'التكلفة التقديرية' : 'Estimated Cost'}</span>
          <p className="text-2xl font-black mt-1 tabular-nums text-emerald-600 dark:text-emerald-400">
            {totalCostEgp.toFixed(2)} {isAr ? 'ج.م' : 'EGP'}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <span className="text-xs text-muted-foreground">{isAr ? 'مهام فاشلة' : 'Failed Jobs'}</span>
          <p className="text-2xl font-black mt-1 tabular-nums text-rose-600 dark:text-rose-400">
            {failedCount}
          </p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'pending', 'processing', 'ready', 'committed', 'failed'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              status === s
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-surface border-border text-muted-foreground'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Jobs Table */}
      <div className="rounded-2xl border border-border bg-surface overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead className="border-b border-border bg-surface-subtle/50 text-muted-foreground">
            <tr>
              <th className="p-3 text-start font-semibold">Job / Tenant</th>
              <th className="p-3 text-start font-semibold">Status</th>
              <th className="p-3 text-start font-semibold">Images / Items</th>
              <th className="p-3 text-start font-semibold">Tokens / Cost</th>
              <th className="p-3 text-end font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {jobs.map((job) => (
              <tr key={job.id} className="hover:bg-surface-subtle/40">
                <td className="p-3">
                  <Link to={`/tenants/${job.tenantId}`} className="font-bold text-foreground hover:text-primary">
                    {job.businessName}
                  </Link>
                  <p className="text-[11px] font-mono text-muted-foreground">{job.id}</p>
                </td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      job.status === 'failed'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'bg-surface-subtle text-foreground'
                    }`}
                  >
                    {job.status}
                  </span>
                </td>
                <td className="p-3 tabular-nums">
                  {job.sourceImagesCount} img → {job.extractedItemsCount} items
                </td>
                <td className="p-3 tabular-nums">
                  {job.tokensUsed.toLocaleString()} tok · {job.estimatedCostEgp} EGP
                </td>
                <td className="p-3 text-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setInspected(job)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border hover:border-primary font-semibold cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>{isAr ? 'فحص' : 'Inspect'}</span>
                  </button>
                  {can('manage_ai') && (
                    <button
                      type="button"
                      onClick={async () => {
                        await superAdminApi.grantAiQuota(job.tenantId, 3, 'Failed job compensation');
                        showToast(isAr ? 'تم منح +3 محاولات' : 'Granted +3 AI imports', 'success');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border hover:border-primary font-semibold cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>+3</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Inspector Modal */}
      {inspected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {inspected.id} — {inspected.businessName}
              </h3>
              <button
                type="button"
                onClick={() => setInspected(null)}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
            {inspected.errorMessage && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-600 dark:text-rose-400">
                {inspected.errorMessage}
              </div>
            )}
            <pre className="max-h-64 overflow-auto rounded-xl bg-background border border-border p-3 text-[11px] font-mono">
              {inspected.extractedPreviewJson || '// No extracted JSON preview'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiImportsPage;
