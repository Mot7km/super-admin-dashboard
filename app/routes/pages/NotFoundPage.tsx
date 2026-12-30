import { Link } from 'react-router-dom';
import { Compass, CreditCard, Home } from 'lucide-react';
import { useTranslation } from '../../context/useTranslation';
import Mot7kmBackground from '../../../src/components/ui/Mot7kmBackground';
import SpotlightCard from '../../../src/components/ui/SpotlightCard';
import LtrNumber from '../../../src/components/ui/LtrNumber';

const NotFoundPage = () => {
  const { t, locale } = useTranslation();
  const isAr = locale === 'ar';

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-x-clip bg-[#050914] p-4 sm:p-6">
      <Mot7kmBackground />

      <div className="relative z-10 mx-auto w-full max-w-xl">
        <SpotlightCard variant="sky">
          <div className="p-8 text-center sm:p-12 space-y-5">
            <div className="flex justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#38BDF8]/12 border border-[#38BDF8]/30 shadow-[0_0_24px_rgba(56,189,248,0.18)]">
                <Compass className="h-8 w-8 text-[#38BDF8]" />
              </div>
            </div>

            <div className="text-7xl font-extrabold sm:text-8xl leading-none">
              <LtrNumber variant="display" className="text-[#F8FAFC]">
                4<span className="text-gradient mx-0.5">0</span>4
              </LtrNumber>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold heading-metallic pb-[0.12em] -mb-[0.12em] sm:text-3xl">
                {t('notFound.title')}
              </h1>
              <p className="text-sm text-[#94A3B8] max-w-md mx-auto leading-relaxed">
                {t('notFound.description')}
              </p>
            </div>

            <div className="pt-2 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link
                to="/"
                className="btn-primary min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs font-bold"
              >
                <Home className="h-4 w-4" />
                <span>{t('notFound.action')}</span>
              </Link>
              <Link
                to="/payments"
                className="btn-secondary min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs font-bold"
              >
                <CreditCard className="h-4 w-4 text-[#7DD3FC]" />
                <span>{isAr ? 'مراجعة تحويلات InstaPay' : 'InstaPay Verification Queue'}</span>
              </Link>
            </div>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
};

export default NotFoundPage;
