import { useEffect, useState } from 'react';
import { Lock, RefreshCw, Rocket, Save, Sparkles } from 'lucide-react';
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
import Tabs from '../../../src/components/ui/Tabs';
import Select from '../../../src/components/ui/Select';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import SpotlightCard from '../../../src/components/ui/SpotlightCard';
import type {
  ProductFeatureItem,
  RoadmapModuleStatus,
  RoadmapOsModule,
} from '../../../src/types/superAdmin';

const FeaturesRoadmapPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const canEdit = can('manage_website_cms');
  const dispatch = useAppDispatch();

  const features = useAppSelector((state) => state.superAdmin.productFeatures);
  const roadmap = useAppSelector((state) => state.superAdmin.roadmapModules);

  const [tab, setTab] = useState<'roadmap' | 'features'>('roadmap');
  const [draftRoadmap, setDraftRoadmap] = useState<Record<string, RoadmapOsModule>>({});
  const [draftFeatures, setDraftFeatures] = useState<Record<string, ProductFeatureItem>>({});

  useEffect(() => {
    void dispatch(fetchFeaturesRoadmapThunk());
  }, [dispatch]);

  const effectiveRoadmap = roadmap.map((m) => draftRoadmap[m.id] ?? m);
  const effectiveFeatures = features.map((f) => draftFeatures[f.id] ?? f);

  return (
    <div className="space-y-6">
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
            className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isAr ? 'نشر وتحديث site:features' : 'Publish site:features'}</span>
          </button>
        )}
      </PageHeader>

      <Tabs<'roadmap' | 'features'>
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'roadmap', label: isAr ? 'خارطة طريق OS (2×2)' : 'Coming Soon OS Roadmap', icon: Rocket },
          { key: 'features', label: isAr ? 'المميزات الحيّة (/features)' : 'Live Features Deck', icon: Sparkles },
        ]}
      />

      {tab === 'roadmap' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {effectiveRoadmap.map((mod) => (
            <SpotlightCard key={mod.id} variant={mod.status === 'live' ? 'sky' : 'default'}>
              <div className="p-5 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <LtrNumber variant="mono" className="text-[10px] uppercase text-[#7DD3FC] font-bold">
                      {mod.moduleKey}
                    </LtrNumber>
                    <h2 className="text-sm font-bold text-[#F8FAFC] mt-0.5">
                      {isAr ? mod.titleAr : mod.titleEn}
                    </h2>
                  </div>
                  <span
                    className="glass-obsidian-recessed inline-flex items-center gap-1 px-2.5 py-1 text-[10px] text-[#CBD5E1]"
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
                    <span className="text-[11px] text-[#94A3B8] block">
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
                    <span className="text-[11px] text-[#94A3B8]">ETA (AR)</span>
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
                      className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                    className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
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
                    className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[rgba(255,255,255,0.08)]">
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
                      className="btn-primary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{isAr ? 'حفظ وتحديث' : 'Save & Publish'}</span>
                    </button>
                  )}
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}

      {tab === 'features' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {effectiveFeatures.map((feat) => (
            <div key={feat.id} className="surface-card rounded-[20px] p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-semibold text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 font-semibold text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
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
                  className="rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 text-[#CBD5E1] outline-none focus:border-[#38BDF8]"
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
                className="w-full rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3 py-2 num-mono text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
              />

              {canEdit && (
                <button
                  type="button"
                  onClick={async () => {
                    await dispatch(saveProductFeatureThunk(feat));
                    showToast(isAr ? 'تم حفظ الميزة' : 'Feature saved', 'success');
                  }}
                  className="btn-primary min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isAr ? 'حفظ الميزة' : 'Save Feature'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FeaturesRoadmapPage;
