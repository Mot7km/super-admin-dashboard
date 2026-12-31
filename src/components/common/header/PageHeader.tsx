import { memo, useTransition, type FC, type ReactNode, type ComponentType } from 'react';
import { RefreshCw, DownloadCloud, CheckCircle2, ChevronRight } from 'lucide-react';
import { useTranslation } from '../../../../app/context/useTranslation';
import { ScrollHorizonDivider } from '../../ui/ScrollHorizonDivider';

export type HeaderBadgeVariant =
  | 'success'
  | 'primary'
  | 'warning'
  | 'destructive'
  | 'info'
  | 'purple'
  | 'cyan'
  | 'gold'
  | 'neutral';

export type PageHeaderBadge = {
  text: string;
  variant?: HeaderBadgeVariant;
  isLive?: boolean;
  icon?: ComponentType<{ className?: string }>;
  tooltip?: string | ReactNode;
};

export type PageHeaderAction = {
  label: string;
  icon?: ComponentType<{ className?: string }>;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  badge?: string;
  disabled?: boolean;
  loading?: boolean;
  title?: string;
};

export type TimeFilterOption = {
  value: string;
  label: string;
};

export type PageHeaderProps = {
  title: string;
  subtitle?: string | ReactNode;
  icon?: ComponentType<{ className?: string }>;
  iconVariant?: 'primary' | 'secondary' | 'emerald' | 'amber' | 'purple' | 'cyan' | 'gold';
  breadcrumb?: string | ReactNode;
  badges?: PageHeaderBadge[];
  timeFilter?: {
    value: string;
    options: TimeFilterOption[];
    onChange: (value: string) => void;
    ariaLabel?: string;
  };
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onExport?: () => void;
  exportLabel?: string;
  primaryAction?: PageHeaderAction;
  children?: ReactNode;
  className?: string;
};

const BADGE_STYLES: Record<
  HeaderBadgeVariant,
  { bg: string; text: string; border: string; dotBg: string }
> = {
  primary: {
    bg: 'bg-[#188AC2]/14',
    text: 'text-[#7DD3FC]',
    border: 'border-[#38BDF8]/30',
    dotBg: 'bg-[#38BDF8]',
  },
  success: {
    bg: 'bg-[#14B8A6]/14',
    text: 'text-[#5EEAD4]',
    border: 'border-[#14B8A6]/32',
    dotBg: 'bg-[#14B8A6]',
  },
  warning: {
    bg: 'bg-[#FBBF24]/12',
    text: 'text-[#FBBF24]',
    border: 'border-[#FBBF24]/30',
    dotBg: 'bg-[#FBBF24]',
  },
  destructive: {
    bg: 'bg-[#F43F5E]/14',
    text: 'text-[#FDA4AF]',
    border: 'border-[#F43F5E]/35',
    dotBg: 'bg-[#F43F5E]',
  },
  info: {
    bg: 'bg-[#38BDF8]/12',
    text: 'text-[#7DD3FC]',
    border: 'border-[#38BDF8]/28',
    dotBg: 'bg-[#38BDF8]',
  },
  /* Remapped away from banned AI purple -> Ocean/Sky */
  purple: {
    bg: 'bg-[#188AC2]/14',
    text: 'text-[#7DD3FC]',
    border: 'border-[#38BDF8]/30',
    dotBg: 'bg-[#38BDF8]',
  },
  cyan: {
    bg: 'bg-[#38BDF8]/12',
    text: 'text-[#7DD3FC]',
    border: 'border-[#38BDF8]/30',
    dotBg: 'bg-[#38BDF8]',
  },
  gold: {
    bg: 'bg-[#F3D98B]/14',
    text: 'text-[#F3D98B]',
    border: 'border-[#D4AF37]/45',
    dotBg: 'bg-[#F3D98B]',
  },
  neutral: {
    bg: 'bg-[rgba(255,255,255,0.05)]',
    text: 'text-[#CBD5E1]',
    border: 'border-[rgba(255,255,255,0.12)]',
    dotBg: 'bg-[#94A3B8]',
  },
};

const ICON_VARIANTS = {
  primary: 'from-[#188AC2]/25 via-[#106BA3]/12 to-transparent border-[#38BDF8]/30 text-[#7DD3FC]',
  secondary: 'from-[#14B8A6]/24 via-[#14B8A6]/10 to-transparent border-[#14B8A6]/32 text-[#5EEAD4]',
  emerald: 'from-[#14B8A6]/24 via-[#14B8A6]/10 to-transparent border-[#14B8A6]/32 text-[#5EEAD4]',
  amber: 'from-[#FBBF24]/22 via-[#FBBF24]/8 to-transparent border-[#FBBF24]/30 text-[#FBBF24]',
  /* Remapped away from banned AI purple -> Ocean/Sky */
  purple: 'from-[#188AC2]/25 via-[#106BA3]/12 to-transparent border-[#38BDF8]/30 text-[#7DD3FC]',
  cyan: 'from-[#38BDF8]/22 via-[#188AC2]/10 to-transparent border-[#38BDF8]/30 text-[#7DD3FC]',
  gold: 'from-[#F3D98B]/24 via-[#D4AF37]/12 to-transparent border-[#D4AF37]/45 text-[#F3D98B]',
};

export const PageHeader: FC<PageHeaderProps> = ({
  title,
  subtitle,
  icon: Icon,
  iconVariant = 'primary',
  breadcrumb,
  badges = [],
  timeFilter,
  onRefresh,
  isRefreshing = false,
  onExport,
  exportLabel,
  primaryAction,
  children,
  className = '',
}) => {
  const { t } = useTranslation();
  const [, startTransition] = useTransition();

  const handlePeriodChange = (val: string) => {
    if (timeFilter) {
      startTransition(() => {
        timeFilter.onChange(val);
      });
    }
  };

  return (
    <header
      className={`relative rounded-[20px] border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/85 backdrop-blur-xl px-5 py-4 sm:px-6 sm:py-5 shadow-[0_8px_32px_rgba(4,8,19,0.45)] space-y-4 ${className}`}
    >
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-3.5">
            {Icon && (
              <div
                className={`h-11 w-11 rounded-xl bg-gradient-to-br ${ICON_VARIANTS[iconVariant]} border flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] mt-0.5`}
              >
                <Icon className="h-5 w-5" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <h1 className="text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold heading-metallic pb-[0.12em] -mb-[0.12em] leading-snug">
                  {title}
                </h1>

                {breadcrumb && (
                  <>
                    <ChevronRight className="h-4 w-4 text-[#64748B] rtl:rotate-180 shrink-0" />
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#188AC2]/14 border border-[#38BDF8]/30 text-xs font-bold text-[#7DD3FC]">
                      {breadcrumb}
                    </span>
                  </>
                )}

                {badges.map((badge, idx) => {
                  const bStyle = BADGE_STYLES[badge.variant || 'success'];
                  const BadgeIcon = badge.icon;

                  return (
                    <div key={idx} className="group relative inline-flex items-center">
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-lg ${bStyle.bg} border ${bStyle.border} px-2.5 py-1 text-xs font-bold ${bStyle.text} num-mono cursor-default transition-all`}
                      >
                        {badge.isLive ? (
                          <span className="relative flex h-2 w-2 shrink-0">
                            <span
                              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${bStyle.dotBg}`}
                            />
                            <span
                              className={`relative inline-flex rounded-full h-2 w-2 ${bStyle.dotBg}`}
                            />
                          </span>
                        ) : BadgeIcon ? (
                          <BadgeIcon className="h-3.5 w-3.5 shrink-0" />
                        ) : null}

                        <span>{badge.text}</span>
                      </div>

                      {badge.tooltip && (
                        <div className="pointer-events-none absolute inset-s-0 top-full mt-2 hidden group-hover:flex flex-col gap-1 w-56 p-2.5 rounded-xl glass-obsidian border border-[rgba(255,255,255,0.14)] shadow-[0_18px_40px_rgba(4,8,19,0.8)] text-[11px] text-[#F8FAFC] z-50">
                          {typeof badge.tooltip === 'string' ? (
                            <div className="flex items-center gap-1.5 text-[#CBD5E1] text-xs leading-relaxed">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#14B8A6] shrink-0" />
                              <span>{badge.tooltip}</span>
                            </div>
                          ) : (
                            badge.tooltip
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {subtitle && (
                <p className="mt-1.5 text-xs text-[#94A3B8] sm:text-sm max-w-[65ch] leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          {timeFilter && (
            <div
              role="tablist"
              aria-label={timeFilter.ariaLabel || 'Select timeframe'}
              className="inline-flex items-center p-1 rounded-xl bg-[#060B18] border border-[rgba(255,255,255,0.10)]"
            >
              {timeFilter.options.map((opt) => {
                const isActive = timeFilter.value === opt.value;
                return (
                  <button
                    key={opt.value}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => handlePeriodChange(opt.value)}
                    className={`relative min-h-[34px] px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer select-none ${
                      isActive
                        ? 'bg-gradient-to-r from-[#106BA3] to-[#188AC2] text-white'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label={t('common.refresh')}
              className="btn-secondary min-h-[40px] flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
              title={t('common.refresh')}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 transition-transform ${
                  isRefreshing ? 'animate-spin text-[#38BDF8]' : 'text-[#94A3B8]'
                }`}
              />
              <span className="hidden md:inline font-medium">
                {isRefreshing ? t('common.loading') : t('common.refresh')}
              </span>
            </button>
          )}

          {onExport && (
            <button
              type="button"
              onClick={onExport}
              aria-label={exportLabel || t('common.export')}
              className="btn-secondary min-h-[40px] flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
              title={exportLabel || t('common.export')}
            >
              <DownloadCloud className="h-3.5 w-3.5 text-[#7DD3FC]" />
              <span className="hidden lg:inline">{exportLabel || t('common.export')}</span>
            </button>
          )}

          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled || primaryAction.loading}
              aria-label={primaryAction.label}
              title={primaryAction.title || primaryAction.label}
              className="btn-primary min-h-[42px] group flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
            >
              {primaryAction.icon && (
                <primaryAction.icon className="h-4 w-4 shrink-0" />
              )}
              <span>{primaryAction.label}</span>
              {primaryAction.badge && (
                <span className="px-1.5 py-0.5 rounded-md bg-white/15 text-[10px] num-mono font-bold">
                  {primaryAction.badge}
                </span>
              )}
            </button>
          )}

          {children}
        </div>
      </div>

      <ScrollHorizonDivider variant={iconVariant === 'gold' ? 'gold' : 'sky'} />
    </header>
  );
};

export default memo(PageHeader);
