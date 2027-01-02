import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lock, RefreshCw, Rocket, Save } from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchFeaturesRoadmapThunk,
  saveProductFeatureThunk,
  saveRoadmapModuleThunk,
  triggerWebsiteRevalidateThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type {
  ProductFeatureItem,
  RoadmapModuleStatus,
  RoadmapOsModule,
} from '../../../src/types/superAdmin';

const INPUT_CLASS =
  'w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#050914] px-3 py-1.5 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8] transition-colors';

const FeaturesRoadmapPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_website_cms');
  const dispatch = useAppDispatch();

  const features = useAppSelector((state) => state.superAdmin.productFeatures);
  const roadmap = useAppSelector((state) => state.superAdmin.roadmapModules);

  const [searchParams] = useSearchParams();
  const tab: 'roadmap' | 'features' =
    searchParams.get('tab') === 'features' ? 'features' : 'roadmap';
  const [draftRoadmap, setDraftRoadmap] = useState<Record<string, RoadmapOsModule>>({});
  const [draftFeatures, setDraftFeatures] = useState<Record<string, ProductFeatureItem>>({});

  useEffect(() => {
    void dispatch(fetchFeaturesRoadmapThunk());
  }, [dispatch]);

  const effectiveRoadmap = roadmap.map((m) => draftRoadmap[m.id] ?? m);
  const effectiveFeatures = features.map((f) => draftFeatures[f.id] ?? f);

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'المميزات وخارطة طريق Coming Soon OS' : 'Product Features & OS Roadmap'}
        subtitle={
          isAr
            ? 'إدارة مميزات المنصة الحالية وترقية وحدات Cloud POS / Staff Ops / KDS / Inventory من Coming Soon إلى Live'
            : 'Control current features and promote Cloud POS, Staff Ops, KDS & Inventory to Beta/Live'
        }
        icon={Rocket}
        iconVariant="primary"
      >
        {canEdit && (
          <button
            type="button"
            onClick={async () => {
              await dispatch(
                triggerWebsiteRevalidateThunk({
                  tags: ['site:features'],
                  paths: ['/features', '/'],
                })
              );
              showToast(
                isAr ? 'تم تحديث كاش المميزات site:features' : 'Revalidated site:features',
                'success'
              );
            }}
            className="btn-primary min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isAr ? 'نشر وتحديث site:features' : 'Publish site:features'}</span>
          </button>
        )}
      </PageHeader>

      {tab === 'roadmap' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {effectiveRoadmap.map((mod) => (
            <div
              key={mod.id}
              className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <div>
                  <div className="flex items-center gap-2">
                    <LtrNumber
                      variant="mono"
                      className="text-[10px] uppercase text-[#7DD3FC] font-bold"
                    >
                      {mod.moduleKey}
                    </LtrNumber>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        mod.status === 'live'
                          ? 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                          : mod.status === 'private_beta'
                            ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                            : 'bg-[rgba(255,255,255,0.06)] text-[#94A3B8]'
                      }`}
                    >
                      {mod.status}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-[#F8FAFC] mt-1">
                    {isAr ? mod.titleAr : mod.titleEn}
                  </h2>
                </div>
                <span
                  className="rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050914] inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-[#CBD5E1] tabular-nums shrink-0"
                  title="Internal counter only — never exposed publicly on mot7km.store"
                >
                  <Lock className="h-3 w-3 text-[#94A3B8]" />
                  <span>
                    Waitlist: <LtrNumber variant="mono">{mod.internalWaitlistCount}</LtrNumber>
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-[#94A3B8] block">
                    {isAr ? 'حالة الإطلاق' : 'Release Stage'}
                  </span>
                  <Select
                    disabled={!canEdit}
                    value={mod.status}
                    onChange={(val) =>
                      setDraftRoadmap((prev) => ({
                        ...prev,
                        [mod.id]: { ...mod, status: val as RoadmapModuleStatus },
                      }))
                    }
                    options={[
                      { value: 'coming_soon', label: 'Coming Soon' },
                      { value: 'private_beta', label: 'Private Beta' },
                      { value: 'live', label: 'Live (Production)' },
                    ]}
                  />
                </div>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#94A3B8]">ETA (AR)</span>
                  <input
                    type="text"
                    dir="rtl"
                    disabled={!canEdit}
                    value={mod.etaLabelAr}
                    onChange={(e) =>
                      setDraftRoadmap((prev) => ({
                        ...prev,
                        [mod.id]: { ...mod, etaLabelAr: e.target.value },
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <textarea
                  rows={2}
                  dir="rtl"
                  disabled={!canEdit}
                  value={mod.teaserDescAr}
                  onChange={(e) =>
                    setDraftRoadmap((prev) => ({
                      ...prev,
                      [mod.id]: { ...mod, teaserDescAr: e.target.value },
                    }))
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
                <textarea
                  rows={2}
                  dir="ltr"
                  disabled={!canEdit}
                  value={mod.teaserDescEn}
                  onChange={(e) =>
                    setDraftRoadmap((prev) => ({
                      ...prev,
                      [mod.id]: { ...mod, teaserDescEn: e.target.value },
                    }))
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[rgba(255,255,255,0.08)]">
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={mod.waitlistEnabled}
                    onChange={(e) =>
                      setDraftRoadmap((prev) => ({
                        ...prev,
                        [mod.id]: { ...mod, waitlistEnabled: e.target.checked },
                      }))
                    }
                    className="accent-[#188AC2]"
                  />
                  <span>{isAr ? 'فتح قائمة الانتظار' : 'Enable Waitlist'}</span>
                </label>

                {canEdit && (
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(saveRoadmapModuleThunk(mod));
                      showToast(
                        isAr ? `تم حفظ وترقية ${mod.moduleKey}` : `Saved ${mod.moduleKey}`,
                        'success'
                      );
                    }}
                    className="btn-primary min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-semibold cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isAr ? 'حفظ وتحديث' : 'Save & Publish'}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'features' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {effectiveFeatures.map((feat) => (
            <div
              key={feat.id}
              className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[rgba(255,255,255,0.08)]">
                <LtrNumber variant="mono" className="text-[11px] font-bold text-[#7DD3FC]">
                  {feat.key} · {feat.interactiveWidgetType}
                </LtrNumber>
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={feat.isVisible}
                    onChange={(e) =>
                      setDraftFeatures((prev) => ({
                        ...prev,
                        [feat.id]: { ...feat, isVisible: e.target.checked },
                      }))
                    }
                    className="accent-[#188AC2]"
                  />
                  <span>{isAr ? 'ظاهر' : 'Visible'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  dir="rtl"
                  disabled={!canEdit}
                  value={feat.titleAr}
                  onChange={(e) =>
                    setDraftFeatures((prev) => ({
                      ...prev,
                      [feat.id]: { ...feat, titleAr: e.target.value },
                    }))
                  }
                  className={`${INPUT_CLASS} font-semibold`}
                />
                <input
                  type="text"
                  dir="ltr"
                  disabled={!canEdit}
                  value={feat.titleEn}
                  onChange={(e) =>
                    setDraftFeatures((prev) => ({
                      ...prev,
                      [feat.id]: { ...feat, titleEn: e.target.value },
                    }))
                  }
                  className={`${INPUT_CLASS} font-semibold`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <textarea
                  rows={2}
                  dir="rtl"
                  disabled={!canEdit}
                  value={feat.bulletsAr.join('\n')}
                  onChange={(e) =>
                    setDraftFeatures((prev) => ({
                      ...prev,
                      [feat.id]: {
                        ...feat,
                        bulletsAr: e.target.value.split('\n').filter(Boolean),
                      },
                    }))
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
                <textarea
                  rows={2}
                  dir="ltr"
                  disabled={!canEdit}
                  value={feat.bulletsEn.join('\n')}
                  onChange={(e) =>
                    setDraftFeatures((prev) => ({
                      ...prev,
                      [feat.id]: {
                        ...feat,
                        bulletsEn: e.target.value.split('\n').filter(Boolean),
                      },
                    }))
                  }
                  className={`${INPUT_CLASS} text-[#CBD5E1]`}
                />
              </div>

              <input
                type="text"
                dir="ltr"
                disabled={!canEdit}
                value={feat.assetWebpUrl}
                onChange={(e) =>
                  setDraftFeatures((prev) => ({
                    ...prev,
                    [feat.id]: { ...feat, assetWebpUrl: e.target.value },
                  }))
                }
                className={`${INPUT_CLASS} num-mono`}
              />

              {canEdit && (
                <div className="pt-2 border-t border-[rgba(255,255,255,0.08)]">
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(saveProductFeatureThunk(feat));
                      showToast(isAr ? 'تم حفظ الميزة' : 'Feature saved', 'success');
                    }}
                    className="btn-primary min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-semibold cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isAr ? 'حفظ الميزة' : 'Save Feature'}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FeaturesRoadmapPage;
