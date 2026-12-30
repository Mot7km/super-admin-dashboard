import { useTranslation } from '../../../app/context/useTranslation';
import { useAppSelector } from '../../store/hooks';
import { Loader } from './Loader';

export function GlobalLoadingOverlay() {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { globalLoading, loadingMode, loadingText } = useAppSelector((state) => state.ui);

  if (!globalLoading) return null;

  const label = loadingText ?? (isAr ? 'جاري التنفيذ...' : 'Processing...');

  if (loadingMode === 'spinner') {
    return (
      <div className="fixed bottom-5 inset-e-5 z-50 glass-bezel-sky rounded-2xl">
        <div className="flex items-center gap-2.5 rounded-[14.5px] glass-obsidian px-4 py-2.5">
          <Loader mode="spinner" size="sm" variant="action" />
          <span className="text-xs font-semibold text-[#F8FAFC]">{label}</span>
        </div>
      </div>
    );
  }

  return <Loader mode="overlay" size="lg" variant="page" text={label} />;
}
