import { ExternalLink } from 'lucide-react';
import { useTranslation } from '../../../app/context/useTranslation';
import ScrollHorizonDivider from '../ui/ScrollHorizonDivider';
import LtrNumber from '../ui/LtrNumber';

const Footer = () => {
  const { t, locale } = useTranslation();
  const isAr = locale === 'ar';

  return (
    <footer className="relative mt-auto bg-[#040813]/90 backdrop-blur-xl pb-safe">
      <ScrollHorizonDivider variant="sky" />
      <div className="flex flex-col gap-3 px-4 py-4 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 safe-padding">
        {/* Untouched Mot7km Brand Lockup */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0A1124] border border-[rgba(255,255,255,0.12)] p-0.5">
            <img
              src="/assets/logo/Mot7km_Logo.png"
              alt="Mot7km Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="font-extrabold text-[#F8FAFC]">{t('layout.brand')}</span>
          <span className="text-[#64748B]">•</span>
          <span className="font-medium text-[#CBD5E1]">{t('layout.slogan')}</span>
        </div>

        {/* Status & Official Site Link */}
        <div className="flex flex-wrap items-center gap-3.5 text-[11px]">
          <div className="flex items-center gap-1.5 font-semibold text-[#5EEAD4]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#14B8A6] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#14B8A6]" />
            </span>
            <span>{isAr ? 'جميع الأنظمة تعمل بكفاءة' : 'All Systems Operational'}</span>
          </div>

          <span className="text-[#64748B]">•</span>

          <a
            href="https://mot7km.store"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#7DD3FC] hover:text-[#38BDF8] transition-colors cursor-pointer"
          >
            <LtrNumber variant="mono">mot7km.store</LtrNumber>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
