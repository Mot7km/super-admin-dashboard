import { useEffect, useState } from 'react';
import { HelpCircle, History, Plus, RefreshCw, Save, Trash2, Users } from 'lucide-react';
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
import Tabs from '../../../src/components/ui/Tabs';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { AboutTimelineItem, FaqItem, FaqScope, TeamMemberItem } from '../../../src/types/superAdmin';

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

  const [tab, setTab] = useState<'faq' | 'about' | 'team'>('faq');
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
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'الأسئلة الشائعة وعن متحكم والفريق' : 'FAQs, About Timeline & Team CMS'}
        subtitle={
          isAr
            ? 'تحرير الأسئلة الشائعة للرئيسية والأسعار، رحلة متحكم، الركائز، وبطاقات الفريق المؤسس'
            : 'Manage / & /pricing FAQs, company timeline, product pillars & founding team profiles'
        }
        icon={HelpCircle}
        iconVariant="cyan"
      >
        {canEdit && (
          <button
            type="button"
            onClick={async () => {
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
            }}
            className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isAr ? 'نشر وتحديث site:faq & about' : 'Publish site:faq & about'}</span>
          </button>
        )}
      </PageHeader>

      <Tabs<'faq' | 'about' | 'team'>
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'faq', label: isAr ? 'الأسئلة الشائعة (FAQ)' : 'FAQ Items', icon: HelpCircle },
          { key: 'about', label: isAr ? 'المخطط الزمني والركائز' : 'Timeline & Pillars', icon: History },
          { key: 'team', label: isAr ? 'الفريق المؤسس' : 'Founding Team', icon: Users },
        ]}
      />

      {tab === 'faq' && (
        <div className="space-y-4 text-xs">
          {effectiveFaqs.map((faq) => (
            <div key={faq.id} className="surface-card rounded-[20px] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                <div className="flex items-center gap-3">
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
                        className="btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold cursor-pointer"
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
                        className="btn-danger inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold cursor-pointer"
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
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-bold text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                  <textarea
                    rows={2}
                    dir="rtl"
                    disabled={!canEdit}
                    value={faq.answerAr}
                    onChange={(e) =>
                      setFaqDrafts((p) => ({ ...p, [faq.id]: { ...faq, answerAr: e.target.value } }))
                    }
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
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
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-bold text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                  />
                  <textarea
                    rows={2}
                    dir="ltr"
                    disabled={!canEdit}
                    value={faq.answerEn}
                    onChange={(e) =>
                      setFaqDrafts((p) => ({ ...p, [faq.id]: { ...faq, answerEn: e.target.value } }))
                    }
                    className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
            </div>
          ))}

          {canEdit && (
            <div className="surface-card rounded-[20px] border-dashed border-[rgba(255,255,255,0.18)] p-5 space-y-3">
              <h3 className="font-bold text-[#F8FAFC] flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-[#38BDF8]" />
                <span>{isAr ? 'إضافة سؤال شائع جديد' : 'Add New FAQ Item'}</span>
              </h3>
              <div className="w-48">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  dir="rtl"
                  value={newQAr}
                  onChange={(e) => setNewQAr(e.target.value)}
                  placeholder="السؤال بالعربية"
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newQEn}
                  onChange={(e) => setNewQEn(e.target.value)}
                  placeholder="Question EN"
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  value={newAAr}
                  onChange={(e) => setNewAAr(e.target.value)}
                  placeholder="الإجابة بالعربية"
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
                <textarea
                  rows={2}
                  dir="ltr"
                  value={newAEn}
                  onChange={(e) => setNewAEn(e.target.value)}
                  placeholder="Answer EN"
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8]"
                />
              </div>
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
                className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة FAQ' : 'Add FAQ'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'about' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC]">
              {isAr ? 'المخطط الزمني (/about)' : 'About Timeline'}
            </h2>
            {effectiveTimeline.map((item) => (
              <div key={item.id} className="surface-card rounded-[20px] p-4 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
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
                    className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 text-[#7DD3FC] outline-none focus:border-[#38BDF8]"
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
                    className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2.5 py-1.5 num-mono text-[#7DD3FC] outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <input
                  type="text"
                  dir="rtl"
                  disabled={!canEdit}
                  value={item.titleAr}
                  onChange={(e) =>
                    setTimelineDrafts((p) => ({ ...p, [item.id]: { ...item, titleAr: e.target.value } }))
                  }
                  className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-bold text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEdit}
                  value={item.titleEn}
                  onChange={(e) =>
                    setTimelineDrafts((p) => ({ ...p, [item.id]: { ...item, titleEn: e.target.value } }))
                  }
                  className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-bold text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
                {canEdit && (
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(saveAboutTimelineThunk(item));
                      showToast(isAr ? 'تم حفظ المرحلة' : 'Timeline saved', 'success');
                    }}
                    className="btn-primary inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 font-bold cursor-pointer"
                  >
                    <Save className="h-3 w-3" />
                    <span>{isAr ? 'حفظ' : 'Save'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC]">
              {isAr ? 'ركائز المنتج (Lucide Icons Only)' : 'Product Pillars'}
            </h2>
            {pillars.map((pil) => (
              <div key={pil.id} className="surface-card rounded-[20px] p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#F8FAFC]">
                    {isAr ? pil.titleAr : pil.titleEn}
                  </span>
                  <span className="glass-obsidian-recessed px-2.5 py-0.5 text-[11px] text-[#7DD3FC]">
                    <LtrNumber variant="mono">lucide:{pil.iconKey}</LtrNumber>
                  </span>
                </div>
                <p className="text-[#CBD5E1]">{isAr ? pil.descAr : pil.descEn}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'team' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {effectiveTeam.map((member) => (
            <div key={member.id} className="surface-card rounded-[20px] p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <LtrNumber variant="mono" className="text-[11px] text-[#7DD3FC] font-bold">
                  {member.email}
                </LtrNumber>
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
              </div>
              <input
                type="text"
                dir="rtl"
                disabled={!canEdit}
                value={member.nameAr}
                onChange={(e) =>
                  setTeamDrafts((p) => ({ ...p, [member.id]: { ...member, nameAr: e.target.value } }))
                }
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-1.5 font-bold text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
              />
              <input
                type="text"
                dir="ltr"
                disabled={!canEdit}
                value={member.roleEn}
                onChange={(e) =>
                  setTeamDrafts((p) => ({ ...p, [member.id]: { ...member, roleEn: e.target.value } }))
                }
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-1.5 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
              />
              <textarea
                rows={2}
                dir="rtl"
                disabled={!canEdit}
                value={member.bioAr}
                onChange={(e) =>
                  setTeamDrafts((p) => ({ ...p, [member.id]: { ...member, bioAr: e.target.value } }))
                }
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-1.5 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
              />
              {canEdit && (
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(saveTeamMemberThunk(member));
                    showToast(isAr ? `تم حفظ ${member.nameAr}` : `Saved ${member.nameEn}`, 'success');
                  }}
                  className="btn-primary min-h-[38px] w-full inline-flex items-center justify-center gap-1 rounded-xl py-2 font-bold cursor-pointer"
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
