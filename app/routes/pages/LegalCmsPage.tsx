import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  Plus,
  RefreshCw,
  Save,
  Scale,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchLegalDocumentsThunk,
  saveLegalDocumentVersionThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import { lintLegalDocumentVersion } from '../../../src/utils/brandComplianceLinter';
import type { LegalDocKey, LegalDocumentVersion } from '../../../src/types/superAdmin';

const INPUT_CLASS =
  'w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8] transition-colors';

const LegalCmsPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_legal');
  const dispatch = useAppDispatch();

  const docs = useAppSelector((state) => state.superAdmin.legalDocs);
  const [docKey, setDocKey] = useState<LegalDocKey>('privacy');
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [draft, setDraft] = useState<LegalDocumentVersion | null>(null);
  const [showDiff, setShowDiff] = useState(false);

  useEffect(() => {
    void dispatch(fetchLegalDocumentsThunk());
  }, [dispatch]);

  const versionsForDoc = useMemo(
    () => docs.filter((d) => d.docKey === docKey),
    [docs, docKey]
  );

  const publishedBaseline = useMemo(
    () => versionsForDoc.find((d) => d.status === 'published') ?? versionsForDoc[0] ?? null,
    [versionsForDoc]
  );

  const activeDoc =
    draft && draft.docKey === docKey
      ? draft
      : versionsForDoc.find((d) => d.id === selectedVersionId) ?? publishedBaseline;

  const issues = useMemo(() => {
    if (!activeDoc) return [];
    return lintLegalDocumentVersion(activeDoc);
  }, [activeDoc]);

  const hasBlocking = issues.some((i) => i.severity === 'error');

  const handleCreateDraftVersion = () => {
    if (!activeDoc) return;
    const minor = versionsForDoc.length;
    const nextDoc: LegalDocumentVersion = {
      ...structuredClone(activeDoc),
      id: `leg-${docKey}-${Date.now()}`,
      version: `v1.${minor}`,
      status: 'draft',
      publishedAt: null,
      changeNote: 'Draft update pending legal review',
    };
    setSelectedVersionId(nextDoc.id);
    setDraft(nextDoc);
  };

  const handleSave = async (publish: boolean) => {
    if (!activeDoc) return;
    if (publish && hasBlocking) {
      showToast(
        isAr
          ? 'أصلح أخطاء التطابق أو الامتثال قبل نشر النسخة القانونية'
          : 'Resolve legal parity/compliance errors before publishing',
        'error'
      );
      return;
    }
    const res = await dispatch(
      saveLegalDocumentVersionThunk({
        doc: { ...activeDoc, status: publish ? 'published' : 'draft' },
        revalidate: publish,
      })
    );
    if (saveLegalDocumentVersionThunk.fulfilled.match(res)) {
      setSelectedVersionId(res.payload.saved.id);
      setDraft(null);
      showToast(
        publish
          ? isAr
            ? `تم نشر ${docKey} (${res.payload.saved.version}) وتحديث site:legal`
            : `Published ${docKey} ${res.payload.saved.version} & revalidated site:legal`
          : isAr
            ? 'تم حفظ المسودة'
            : 'Draft saved',
        'success'
      );
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'مركز السياسات القانونية بالإصدارات' : 'Legal Documents & Version Control'}
        subtitle={
          isAr
            ? 'إدارة موثّقة لصفحات /privacy و /terms و /usage مع 3 بطاقات ملخص وعارض فروقات وتوحيد support@mot7km.store'
            : 'Versioned CMS for /privacy, /terms, and /usage with AR/EN parity checks & Diff Viewer'
        }
        icon={Scale}
        iconVariant="amber"
        badges={
          activeDoc
            ? [
                {
                  text: `${activeDoc.version} · ${activeDoc.status.toUpperCase()}`,
                  variant: activeDoc.status === 'published' ? 'success' : 'warning',
                },
              ]
            : undefined
        }
      >
        <SegmentedControl<LegalDocKey>
          selectedValue={docKey}
          onChange={(k) => {
            setDocKey(k);
            setSelectedVersionId(null);
            setDraft(null);
          }}
          options={[
            { value: 'privacy', label: '/privacy' },
            { value: 'terms', label: '/terms' },
            { value: 'usage', label: '/usage' },
          ]}
        />
      </PageHeader>

      {activeDoc && (
        <div className="space-y-4 text-xs">
          {/* Version Toolbar */}
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {versionsForDoc.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedVersionId(v.id);
                    setDraft(structuredClone(v));
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    activeDoc.id === v.id
                      ? 'border-[#38BDF8]/55 bg-[#106BA3]/20 text-[#7DD3FC]'
                      : 'border-[rgba(255,255,255,0.1)] bg-[#0B1226] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <LtrNumber variant="mono">{v.version}</LtrNumber> ({v.status})
                </button>
              ))}
              {canEdit && (
                <button
                  type="button"
                  onClick={handleCreateDraftVersion}
                  className="btn-secondary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إصدار مسودة جديد' : 'New Draft Version'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowDiff((v) => !v)}
                className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                <GitCompare className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>{isAr ? 'عارض الفروقات (Diff)' : 'Diff Viewer'}</span>
              </button>
              {canEdit && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleSave(false)}
                    className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isAr ? 'حفظ المسودة' : 'Save Draft'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSave(true)}
                    className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{isAr ? 'نشر وتحديث site:legal' : 'Publish & Revalidate'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Compliance / Parity Check */}
          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-[#F8FAFC]">
                {issues.length === 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-[#14B8A6]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />
                )}
                <span>
                  {isAr ? 'فحص تطابق AR/EN وصحة البريد القانوني' : 'AR/EN Parity & Compliance Check'}
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                  issues.length === 0
                    ? 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                    : 'bg-[#FBBF24]/15 text-[#FBBF24]'
                }`}
              >
                {issues.length === 0
                  ? isAr
                    ? 'متطابق'
                    : 'Passed'
                  : `${issues.length} ${isAr ? 'ملاحظات' : 'issues'}`}
              </span>
            </div>
            {issues.map((iss, idx) => (
              <p
                key={idx}
                className={
                  iss.severity === 'error'
                    ? 'text-[#FDA4AF] font-semibold'
                    : 'text-[#FBBF24]'
                }
              >
                • {isAr ? iss.messageAr : iss.messageEn}
              </p>
            ))}
          </div>

          {/* Diff Viewer */}
          {showDiff && publishedBaseline && (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-3">
              <div className="pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h3 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr
                    ? `مقارنة ${activeDoc.version} مقابل النسخة المنشورة (${publishedBaseline.version})`
                    : `Diff: ${activeDoc.version} vs Published (${publishedBaseline.version})`}
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="comparison-card-negative rounded-lg p-3.5 space-y-1.5">
                  <span className="text-[10px] font-bold eyebrow-latin text-[#FDA4AF] tabular-nums">
                    {isAr ? 'النسخة المنشورة السابقة' : 'Published Baseline'} ({publishedBaseline.version})
                  </span>
                  <pre
                    dir="rtl"
                    className="text-[11px] text-[#CBD5E1] whitespace-pre-wrap max-h-52 overflow-y-auto"
                  >
                    {publishedBaseline.clauses.map((c) => `${c.titleAr}\n${c.bodyAr}`).join('\n---\n')}
                  </pre>
                </div>
                <div className="comparison-card-positive rounded-lg p-3.5 space-y-1.5">
                  <span className="text-[10px] font-bold eyebrow-latin text-[#5EEAD4] tabular-nums">
                    {isAr ? 'النسخة الحالية قيد المراجعة' : 'Active Working Version'} ({activeDoc.version})
                  </span>
                  <pre
                    dir="rtl"
                    className="text-[11px] text-[#F8FAFC] whitespace-pre-wrap max-h-52 overflow-y-auto"
                  >
                    {activeDoc.clauses.map((c) => `${c.titleAr}\n${c.bodyAr}`).join('\n---\n')}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* 3 Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeDoc.summaryCards.map((card, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-2"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[rgba(255,255,255,0.08)]">
                  <span className="num-mono text-[11px] text-[#7DD3FC] font-bold tabular-nums">
                    Summary Card #{idx + 1}
                  </span>
                </div>
                <input
                  type="text"
                  dir="rtl"
                  disabled={!canEdit}
                  value={card.titleAr}
                  onChange={(e) =>
                    setDraft({
                      ...activeDoc,
                      summaryCards: activeDoc.summaryCards.map((c, i) =>
                        i === idx ? { ...c, titleAr: e.target.value } : c
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} font-semibold`}
                />
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEdit}
                  value={card.titleEn}
                  onChange={(e) =>
                    setDraft({
                      ...activeDoc,
                      summaryCards: activeDoc.summaryCards.map((c, i) =>
                        i === idx ? { ...c, titleEn: e.target.value } : c
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} font-semibold`}
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  disabled={!canEdit}
                  value={card.descAr}
                  onChange={(e) =>
                    setDraft({
                      ...activeDoc,
                      summaryCards: activeDoc.summaryCards.map((c, i) =>
                        i === idx ? { ...c, descAr: e.target.value } : c
                      ),
                    })
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
              </div>
            ))}
          </div>

          {/* Clauses */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-[#F8FAFC] tabular-nums">
                {isAr ? 'بنود الوثيقة (AR / EN)' : 'Document Clauses'} ({activeDoc.clauses.length})
              </h3>
              {canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...activeDoc,
                      clauses: [
                        ...activeDoc.clauses,
                        {
                          id: `cl-${Date.now()}`,
                          anchorId: `clause-${activeDoc.clauses.length + 1}`,
                          titleAr: '',
                          titleEn: '',
                          bodyAr: '',
                          bodyEn: '',
                        },
                      ],
                    })
                  }
                  className="btn-secondary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إضافة بند' : 'Add Clause'}</span>
                </button>
              )}
            </div>

            {activeDoc.clauses.map((cl) => (
              <div
                key={cl.id}
                className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-2.5"
              >
                <div className="pb-2 border-b border-[rgba(255,255,255,0.08)]">
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!canEdit}
                    value={cl.anchorId}
                    onChange={(e) =>
                      setDraft({
                        ...activeDoc,
                        clauses: activeDoc.clauses.map((c) =>
                          c.id === cl.id ? { ...c, anchorId: e.target.value } : c
                        ),
                      })
                    }
                    className="rounded-md border border-[rgba(255,255,255,0.12)] bg-[#0B1226] px-2.5 py-1 num-mono text-[11px] text-[#7DD3FC] outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <input
                      type="text"
                      dir="rtl"
                      disabled={!canEdit}
                      value={cl.titleAr}
                      onChange={(e) =>
                        setDraft({
                          ...activeDoc,
                          clauses: activeDoc.clauses.map((c) =>
                            c.id === cl.id ? { ...c, titleAr: e.target.value } : c
                          ),
                        })
                      }
                      placeholder="عنوان البند (AR)"
                      className={`${INPUT_CLASS} font-semibold`}
                    />
                    <textarea
                      rows={3}
                      dir="rtl"
                      disabled={!canEdit}
                      value={cl.bodyAr}
                      onChange={(e) =>
                        setDraft({
                          ...activeDoc,
                          clauses: activeDoc.clauses.map((c) =>
                            c.id === cl.id ? { ...c, bodyAr: e.target.value } : c
                          ),
                        })
                      }
                      placeholder="نص البند (AR)"
                      className={`${INPUT_CLASS} text-[#CBD5E1]`}
                    />
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={cl.titleEn}
                      onChange={(e) =>
                        setDraft({
                          ...activeDoc,
                          clauses: activeDoc.clauses.map((c) =>
                            c.id === cl.id ? { ...c, titleEn: e.target.value } : c
                          ),
                        })
                      }
                      placeholder="Clause Title (EN)"
                      className={`${INPUT_CLASS} font-semibold`}
                    />
                    <textarea
                      rows={3}
                      dir="ltr"
                      disabled={!canEdit}
                      value={cl.bodyEn}
                      onChange={(e) =>
                        setDraft({
                          ...activeDoc,
                          clauses: activeDoc.clauses.map((c) =>
                            c.id === cl.id ? { ...c, bodyEn: e.target.value } : c
                          ),
                        })
                      }
                      placeholder="Clause Body (EN)"
                      className={`${INPUT_CLASS} text-[#CBD5E1]`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LegalCmsPage;
