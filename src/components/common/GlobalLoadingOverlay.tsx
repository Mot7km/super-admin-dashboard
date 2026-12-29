import { useTranslation } from '../../../app/context/LanguageContext';
import { useAppSelector } from '../../store/hooks';
import { Loader } from './Loader';

/**
 * Global Redux-driven loading indicator.
 * Renders either a full-screen overlay or a floating corner spinner pill
 * depending on `state.ui.loadingMode`.
 */
export function GlobalLoadingOverlay() {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { globalLoading, loadingMode, loadingText } = useAppSelector((state) => state.ui);

  if (!globalLoading) return null;

  const label = loadingText ?? (isAr ? 'جاري التنفيذ...' : 'Processing...');

  if (loadingMode === 'spinner') {
    return (
      <div className="fixed bottom-5 inset-e-5 z-50 flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--card)] px-4 py-2.5 shadow-xl">
        <Loader mode="spinner" size="sm" variant="action" />
        <span className="text-xs font-semibold text-[var(--text-primary)]">{label}</span>
      </div>
    );
  }

  return <Loader mode="overlay" size="lg" variant="page" text={label} />;
}
