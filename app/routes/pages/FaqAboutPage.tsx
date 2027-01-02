import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HelpCircle, Layers, Plus, RefreshCw, Save, Trash2, Users } from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  deleteFaqItemThunk,
  fetchContentCmsThunk,
  saveAboutTimelineThunk,
  saveFaqItemThunk,
  saveTeamMemberThunk,
  triggerWebsiteRevalidateThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { AboutTimelineItem, FaqItem, FaqScope, TeamMemberItem } from '../../../src/types/superAdmin';

const INPUT_CLASS =
  'w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#0B1226] px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8] transition-colors';

const FaqAboutPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_website_cms');
  const dispatch = useAppDispatch();

  const faqs = useAppSelector((state) => state.superAdmin.faqs);
  const timeline = useAppSelector((state) => state.superAdmin.aboutTimeline);
  const pillars = useAppSelector((state) => state.superAdmin.aboutPillars);
  const team = useAppSelector((state) => state.superAdmin.teamMembers);

  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const tab: 'faq' | 'about' | 'team' =
    rawTab === 'about' || rawTab === 'team' ? rawTab : 'faq';
  const [faqDrafts, setFaqDrafts] = useState<Record<string, FaqItem>>({});
  const [timelineDrafts, setTimelineDrafts] = useState<Record<string, AboutTimelineItem>>({});
  const [teamDrafts, setTeamDrafts] = useState<Record<string, TeamMemberItem>>({});

  const [newFaqScope, setNewFaqScope] = useState<FaqScope>('both');
  const [newQAr, setNewQAr] = useState('');
  const [newQEn, setNewQEn] = useState('');
  const [newAAr, setNewAAr] = useState('');
  const [newAEn, setNewAEn] = useState('');

  useEffect(() => {
    void dispatch(fetchContentCmsThunk());
  }, [dispatch]);

  const effectiveFaqs = faqs.map((f) => faqDrafts[f.id] ?? f);
  const effectiveTimeline = timeline.map((t) => timelineDrafts[t.id] ?? t);
  const effectiveTeam = team.map((m) => teamDrafts[m.id] ?? m);

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'الأسئلة الشائعة وعن متحكم والفريق' : 'FAQs, About Timeline & Team CMS'}
        subtitle={
          isAr
            ? 'تحرير الأسئلة الشائعة للرئيسية والأسعار، رحلة متحكم، الركائز، وبطاقات الفريق المؤسس'
            : 'Manage / & /pricing FAQs, company timeline, product pillars & founding team profiles'
        }
        icon={HelpCircle}
        iconVariant="cyan"
        badges={[
          {
            text:
              tab === 'faq'
                ? `${effectiveFaqs.length} FAQs`
                : tab === 'about'
                  ? `${effectiveTimeline.length} milestones`
                  : `${effectiveTeam.length} members`,
            variant: 'cyan',
          },
        ]}
        primaryAction={
          canEdit
            ? {
                label: isAr ? 'نشر وتحديث site:faq & about' : 'Publish site:faq & about',
                icon: RefreshCw,
                onClick: async () => {
                  await dispatch(
                    triggerWebsiteRevalidateThunk({
                      tags: ['site:faq', 'site:about'],
                      paths: ['/', '/pricing', '/about'],
                    })
                  );
                  showToast(
                    isAr ? 'تم تحديث site:faq و site:about' : 'Revalidated site:faq & site:about',
                    'success'
                  );
                },
              }
            : undefined
        }
      />

      {tab === 'faq' && (
        <div className="space-y-4 text-xs">
          {effectiveFaqs.map((faq, idx) => (
            <div
              key={faq.id}
              className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] font-bold text-[#7DD3FC] tabular-nums">
                    #{idx + 1}
                  </span>
                  <div className="w-44">
                    <Select
                      disabled={!canEdit}
                      value={faq.scope}
                      onChange={(val) =>
                        setFaqDrafts((p) => ({
                          ...p,
                          [faq.id]: { ...faq, scope: val as FaqScope },
                        }))
                      }
                      options={[
                        { value: 'both', label: 'Home & Pricing' },
                        { value: 'home', label: 'Home Only' },
                        { value: 'pricing', label: 'Pricing Only' },
                      ]}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 font-semibold text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={faq.isPublished}
                      onChange={(e) =>
                        setFaqDrafts((p) => ({
                          ...p,
                          [faq.id]: { ...faq, isPublished: e.target.checked },
                        }))
                      }
                      className="accent-[#188AC2]"
                    />
                    <span>{isAr ? 'منشور' : 'Published'}</span>
                  </label>
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatch(saveFaqItemThunk(faq));
                          showToast(isAr ? 'تم حفظ السؤال' : 'FAQ saved', 'success');
                        }}
                        className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Save className="h-3 w-3" />
                        <span>{isAr ? 'حفظ' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatch(deleteFaqItemThunk(faq.id));
                          showToast(isAr ? 'تم حذف السؤال' : 'FAQ deleted', 'info');
                        }}
                        className="btn-danger inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                        aria-label="Delete FAQ"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <input
                    type="text"
                    dir="rtl"
                    disabled={!canEdit}
                    value={faq.questionAr}
                    onChange={(e) =>
                      setFaqDrafts((p) => ({ ...p, [faq.id]: { ...faq, questionAr: e.target.value } }))
                    }
                    className={`${INPUT_CLASS} font-semibold`}
                  />
                  <textarea
                    rows={2}
                    dir="rtl"
                    disabled={!canEdit}
                    value={faq.answerAr}
                    onChange={(e) =>
                      setFaqDrafts((p) => ({ ...p, [faq.id]: { ...faq, answerAr: e.target.value } }))
                    }
                    className={`${INPUT_CLASS} text-[#CBD5E1]`}
                  />
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!canEdit}
                    value={faq.questionEn}
                    onChange={(e) =>
                      setFaqDrafts((p) => ({ ...p, [faq.id]: { ...faq, questionEn: e.target.value } }))
                    }
                    className={`${INPUT_CLASS} font-semibold`}
                  />
                  <textarea
                    rows={2}
                    dir="ltr"
                    disabled={!canEdit}
                    value={faq.answerEn}
                    onChange={(e) =>
                      setFaqDrafts((p) => ({ ...p, [faq.id]: { ...faq, answerEn: e.target.value } }))
                    }
                    className={`${INPUT_CLASS} text-[#CBD5E1]`}
                  />
                </div>
              </div>
            </div>
          ))}

          {canEdit && (
            <div className="rounded-xl border border-dashed border-[rgba(255,255,255,0.16)] bg-[#070D1D]/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-[#38BDF8]" />
                  <span>{isAr ? 'إضافة سؤال شائع جديد' : 'Add New FAQ Item'}</span>
                </h3>
                <div className="w-44">
                  <Select
                    value={newFaqScope}
                    onChange={(val) => setNewFaqScope(val as FaqScope)}
                    options={[
                      { value: 'both', label: 'Home & Pricing' },
                      { value: 'home', label: 'Home Only' },
                      { value: 'pricing', label: 'Pricing Only' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  dir="rtl"
                  value={newQAr}
                  onChange={(e) => setNewQAr(e.target.value)}
                  placeholder="السؤال بالعربية"
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newQEn}
                  onChange={(e) => setNewQEn(e.target.value)}
                  placeholder="Question EN"
                  className={INPUT_CLASS}
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  value={newAAr}
                  onChange={(e) => setNewAAr(e.target.value)}
                  placeholder="الإجابة بالعربية"
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
                <textarea
                  rows={2}
                  dir="ltr"
                  value={newAEn}
                  onChange={(e) => setNewAEn(e.target.value)}
                  placeholder="Answer EN"
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    if (!newQAr.trim() || !newQEn.trim()) {
                      showToast(isAr ? 'أدخل السؤال باللغتين' : 'Enter question in AR & EN', 'error');
                      return;
                    }
                    await dispatch(
                      saveFaqItemThunk({
                        id: `faq-${Date.now()}`,
                        scope: newFaqScope,
                        questionAr: newQAr.trim(),
                        questionEn: newQEn.trim(),
                        answerAr: newAAr.trim(),
                        answerEn: newAEn.trim(),
                        sortOrder: faqs.length + 1,
                        isPublished: true,
                      })
                    );
                    setNewQAr('');
                    setNewQEn('');
                    setNewAAr('');
                    setNewAEn('');
                    showToast(isAr ? 'تمت إضافة السؤال' : 'FAQ added', 'success');
                  }}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إضافة FAQ' : 'Add FAQ'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'about' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-xs">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                {isAr ? 'المخطط الزمني (/about)' : 'About Timeline'}
              </h2>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">
                {effectiveTimeline.length} {isAr ? 'مراحل' : 'stages'}
              </span>
            </div>

            {effectiveTimeline.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[rgba(255,255,255,0.08)]">
                  <div className="grid grid-cols-2 gap-2 flex-1 min-w-[220px]">
                    <input
                      type="text"
                      dir="rtl"
                      disabled={!canEdit}
                      value={item.stageLabelAr}
                      onChange={(e) =>
                        setTimelineDrafts((p) => ({
                          ...p,
                          [item.id]: { ...item, stageLabelAr: e.target.value },
                        }))
                      }
                      className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#0B1226] px-2.5 py-1.5 text-xs text-[#7DD3FC] outline-none focus:border-[#38BDF8]"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canEdit}
                      value={item.stageLabelEn}
                      onChange={(e) =>
                        setTimelineDrafts((p) => ({
                          ...p,
                          [item.id]: { ...item, stageLabelEn: e.target.value },
                        }))
                      }
                      className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#0B1226] px-2.5 py-1.5 num-mono text-xs text-[#7DD3FC] tabular-nums outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={async () => {
                        await dispatch(saveAboutTimelineThunk(item));
                        showToast(isAr ? 'تم حفظ المرحلة' : 'Timeline saved', 'success');
                      }}
                      className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <Save className="h-3 w-3" />
                      <span>{isAr ? 'حفظ' : 'Save'}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    dir="rtl"
                    disabled={!canEdit}
                    value={item.titleAr}
                    onChange={(e) =>
                      setTimelineDrafts((p) => ({ ...p, [item.id]: { ...item, titleAr: e.target.value } }))
                    }
                    className={`${INPUT_CLASS} font-semibold`}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    disabled={!canEdit}
                    value={item.titleEn}
                    onChange={(e) =>
                      setTimelineDrafts((p) => ({ ...p, [item.id]: { ...item, titleEn: e.target.value } }))
                    }
                    className={`${INPUT_CLASS} font-semibold`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#38BDF8]" />
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'ركائز المنتج (Lucide Icons Only)' : 'Product Pillars'}
                </h2>
              </div>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">{pillars.length}</span>
            </div>

            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {pillars.map((pil) => (
                <div key={pil.id} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F8FAFC]">
                      {isAr ? pil.titleAr : pil.titleEn}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/10 border border-[#38BDF8]/25 text-[11px] text-[#7DD3FC]">
                      <LtrNumber variant="mono">lucide:{pil.iconKey}</LtrNumber>
                    </span>
                  </div>
                  <p className="text-[#94A3B8] leading-relaxed">
                    {isAr ? pil.descAr : pil.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'team' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {effectiveTeam.map((member) => (
            <div
              key={member.id}
              className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <div className="flex items-center gap-2 min-w-0">
                  <Users className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                  <LtrNumber variant="mono" className="text-[11px] text-[#7DD3FC] font-semibold truncate">
                    {member.email}
                  </LtrNumber>
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#CBD5E1] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={member.isVisible}
                    onChange={(e) =>
                      setTeamDrafts((p) => ({
                        ...p,
                        [member.id]: { ...member, isVisible: e.target.checked },
                      }))
                    }
                    className="accent-[#188AC2] cursor-pointer"
                  />
                  <span>{isAr ? 'ظاهر' : 'Visible'}</span>
                </label>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  dir="rtl"
                  disabled={!canEdit}
                  value={member.nameAr}
                  onChange={(e) =>
                    setTeamDrafts((p) => ({ ...p, [member.id]: { ...member, nameAr: e.target.value } }))
                  }
                  className={`${INPUT_CLASS} font-semibold`}
                />
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEdit}
                  value={member.roleEn}
                  onChange={(e) =>
                    setTeamDrafts((p) => ({ ...p, [member.id]: { ...member, roleEn: e.target.value } }))
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  disabled={!canEdit}
                  value={member.bioAr}
                  onChange={(e) =>
                    setTeamDrafts((p) => ({ ...p, [member.id]: { ...member, bioAr: e.target.value } }))
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
              </div>

              {canEdit && (
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(saveTeamMemberThunk(member));
                    showToast(isAr ? `تم حفظ ${member.nameAr}` : `Saved ${member.nameEn}`, 'success');
                  }}
                  className="btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isAr ? 'حفظ العضو' : 'Save Member'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FaqAboutPage;
