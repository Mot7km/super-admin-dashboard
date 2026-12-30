import type { FC } from 'react';
import { useTranslation } from '../../../app/context/useTranslation';
import { Sparkles, Shield, Search, Filter } from 'lucide-react';
import LtrNumber from '../ui/LtrNumber';
import ScrollHorizonDivider from '../ui/ScrollHorizonDivider';

type GenericModulePageProps = {
  titleKey: string;
  descriptionKey?: string;
  category: string;
};

export const GenericModulePage: FC<GenericModulePageProps> = ({
  titleKey,
  descriptionKey,
  category,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-bold text-[#7DD3FC] bg-[#38BDF8]/12 px-2.5 py-0.5 rounded-full border border-[#38BDF8]/30">
              {category}
            </span>
            <LtrNumber variant="mono" className="text-xs text-[#94A3B8]">
              / {t(titleKey)}
            </LtrNumber>
          </div>
          <h1 className="text-2xl font-extrabold heading-metallic pb-[0.12em] -mb-[0.12em] sm:text-3xl">
            {t(titleKey)}
          </h1>
          <p className="text-xs text-[#94A3B8] sm:text-sm mt-1">
            {descriptionKey
              ? t(descriptionKey)
              : `إدارة ومراقبة قسم ${t(titleKey)} في منظومة متحكم المركزية.`}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="absolute inset-s-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="بحث في البيانات..."
              className="min-h-[40px] rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] py-2 ps-9 pe-4 text-xs font-medium text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none"
            />
          </div>
          <button
            type="button"
            className="btn-secondary min-h-[40px] flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Filter className="h-4 w-4" />
            <span>فلترة</span>
          </button>
        </div>
        <ScrollHorizonDivider variant="sky" />
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card rounded-[20px] p-5">
          <span className="text-xs font-medium text-[#94A3B8]">الحالة التشغيلية</span>
          <div className="text-xl font-bold mt-2 flex items-center gap-2 text-[#5EEAD4]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#14B8A6] animate-pulse" />
            <span>نشط ومتصل</span>
          </div>
        </div>

        <div className="surface-card rounded-[20px] p-5">
          <span className="text-xs font-medium text-[#94A3B8]">السجلات المفهرسة</span>
          <div className="text-xl font-bold mt-2 text-[#F8FAFC]">
            <LtrNumber variant="display">1,240</LtrNumber>{' '}
            <span className="text-xs text-[#94A3B8] font-normal">سجل</span>
          </div>
        </div>

        <div className="surface-card rounded-[20px] p-5">
          <span className="text-xs font-medium text-[#94A3B8]">مستوى الأمان والصلاحيات</span>
          <div className="text-xl font-bold mt-2 flex items-center gap-1.5 text-[#7DD3FC]">
            <Shield className="h-4 w-4 text-[#38BDF8]" />
            <span>Root Admin Only</span>
          </div>
        </div>
      </div>

      {/* Main Container Placeholder */}
      <div className="surface-card rounded-[24px] p-8 text-center space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-[#38BDF8]/12 border border-[#38BDF8]/30 text-[#38BDF8] flex items-center justify-center mx-auto">
          <Sparkles className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-bold text-[#F8FAFC]">لوحة {t(titleKey)}</h3>
        <p className="text-xs text-[#94A3B8] max-w-md mx-auto leading-relaxed">
          هذه الوحدة مربوطة الآن بهيكل التنقل الرئيسي لمنصة المشرف العام. سيتم ربط الـ API والعمليات
          المباشرة في التحديثات القادمة.
        </p>
      </div>
    </div>
  );
};

export default GenericModulePage;
