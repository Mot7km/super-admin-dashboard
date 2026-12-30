import { memo, type FC, type ReactNode, type ComponentType, type KeyboardEvent } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { LtrNumber } from '../../ui/LtrNumber';

export type KpiVariant =
  | 'primary'
  | 'success'
  | 'warning'
  | 'destructive'
  | 'info'
  | 'purple'
  | 'cyan'
  | 'gold';

export type KpiBadgeConfig = {
  text: string;
  trend?: 'up' | 'down' | 'neutral';
  isLive?: boolean;
  icon?: ComponentType<{ className?: string }>;
  variant?: KpiVariant;
};

export type KpiFooterConfig = {
  label: string;
  value: ReactNode;
  icon?: ComponentType<{ className?: string }>;
};

export type TelemetryKpiCardProps = {
  title: string;
  value: string | number;
  subValue?: string | ReactNode;
  icon: ComponentType<{ className?: string }>;
  variant?: KpiVariant;
  badge?: KpiBadgeConfig;
  progress?: {
    value: number;
    color?: string;
  };
  footer?: KpiFooterConfig;
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
  'aria-label'?: string;
};

const VARIANT_CONFIG: Record<
  KpiVariant,
  {
    laserColor: string;
    iconGradient: string;
    iconBorder: string;
    iconColor: string;
    activeBorder: string;
    hoverBorder: string;
    progressFill: string;
    valueColor: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }
> = {
  primary: {
    laserColor: '#38BDF8',
    iconGradient: 'from-[#188AC2]/25 via-[#106BA3]/10 to-transparent',
    iconBorder: 'border-[#38BDF8]/30',
    iconColor: 'text-[#7DD3FC]',
    activeBorder: 'border-[#38BDF8]/65',
    hoverBorder: 'hover:border-[#38BDF8]/40',
    progressFill: 'from-[#106BA3] via-[#188AC2] to-[#38BDF8]',
    valueColor: 'text-[#F8FAFC]',
    badgeBg: 'bg-[#188AC2]/14',
    badgeText: 'text-[#7DD3FC]',
    badgeBorder: 'border-[#38BDF8]/30',
  },
  success: {
    laserColor: '#14B8A6',
    iconGradient: 'from-[#14B8A6]/24 via-[#14B8A6]/8 to-transparent',
    iconBorder: 'border-[#14B8A6]/35',
    iconColor: 'text-[#5EEAD4]',
    activeBorder: 'border-[#14B8A6]/65',
    hoverBorder: 'hover:border-[#14B8A6]/45',
    progressFill: 'from-[#0F766E] via-[#14B8A6] to-[#5EEAD4]',
    valueColor: 'text-[#5EEAD4]',
    badgeBg: 'bg-[#14B8A6]/14',
    badgeText: 'text-[#5EEAD4]',
    badgeBorder: 'border-[#14B8A6]/32',
  },
  warning: {
    laserColor: '#FBBF24',
    iconGradient: 'from-[#FBBF24]/22 via-[#FBBF24]/8 to-transparent',
    iconBorder: 'border-[#FBBF24]/30',
    iconColor: 'text-[#FBBF24]',
    activeBorder: 'border-[#FBBF24]/60',
    hoverBorder: 'hover:border-[#FBBF24]/40',
    progressFill: 'from-[#D97706] via-[#FBBF24] to-[#F3D98B]',
    valueColor: 'text-[#FBBF24]',
    badgeBg: 'bg-[#FBBF24]/12',
    badgeText: 'text-[#FBBF24]',
    badgeBorder: 'border-[#FBBF24]/30',
  },
  destructive: {
    laserColor: '#F43F5E',
    iconGradient: 'from-[#F43F5E]/22 via-[#F43F5E]/8 to-transparent',
    iconBorder: 'border-[#F43F5E]/35',
    iconColor: 'text-[#FDA4AF]',
    activeBorder: 'border-[#F43F5E]/65',
    hoverBorder: 'hover:border-[#F43F5E]/45',
    progressFill: 'from-[#E11D48] via-[#F43F5E] to-[#FDA4AF]',
    valueColor: 'text-[#FDA4AF]',
    badgeBg: 'bg-[#F43F5E]/14',
    badgeText: 'text-[#FDA4AF]',
    badgeBorder: 'border-[#F43F5E]/35',
  },
  info: {
    laserColor: '#38BDF8',
    iconGradient: 'from-[#38BDF8]/22 via-[#188AC2]/8 to-transparent',
    iconBorder: 'border-[#38BDF8]/30',
    iconColor: 'text-[#7DD3FC]',
    activeBorder: 'border-[#38BDF8]/65',
    hoverBorder: 'hover:border-[#38BDF8]/40',
    progressFill: 'from-[#106BA3] via-[#188AC2] to-[#7DD3FC]',
    valueColor: 'text-[#7DD3FC]',
    badgeBg: 'bg-[#38BDF8]/12',
    badgeText: 'text-[#7DD3FC]',
    badgeBorder: 'border-[#38BDF8]/28',
  },
  /* Remapped away from banned AI purple -> Ocean/Sky */
  purple: {
    laserColor: '#188AC2',
    iconGradient: 'from-[#188AC2]/25 via-[#106BA3]/10 to-transparent',
    iconBorder: 'border-[#38BDF8]/30',
    iconColor: 'text-[#7DD3FC]',
    activeBorder: 'border-[#38BDF8]/65',
    hoverBorder: 'hover:border-[#38BDF8]/40',
    progressFill: 'from-[#106BA3] via-[#188AC2] to-[#38BDF8]',
    valueColor: 'text-[#F8FAFC]',
    badgeBg: 'bg-[#188AC2]/14',
    badgeText: 'text-[#7DD3FC]',
    badgeBorder: 'border-[#38BDF8]/30',
  },
  cyan: {
    laserColor: '#38BDF8',
    iconGradient: 'from-[#38BDF8]/22 via-[#14B8A6]/10 to-transparent',
    iconBorder: 'border-[#38BDF8]/30',
    iconColor: 'text-[#7DD3FC]',
    activeBorder: 'border-[#38BDF8]/60',
    hoverBorder: 'hover:border-[#38BDF8]/40',
    progressFill: 'from-[#188AC2] via-[#38BDF8] to-[#5EEAD4]',
    valueColor: 'text-[#7DD3FC]',
    badgeBg: 'bg-[#38BDF8]/12',
    badgeText: 'text-[#7DD3FC]',
    badgeBorder: 'border-[#38BDF8]/30',
  },
  gold: {
    laserColor: '#F3D98B',
    iconGradient: 'from-[#F3D98B]/24 via-[#D4AF37]/10 to-transparent',
    iconBorder: 'border-[#D4AF37]/45',
    iconColor: 'text-[#F3D98B]',
    activeBorder: 'border-[#F3D98B]/70',
    hoverBorder: 'hover:border-[#F3D98B]/50',
    progressFill: 'from-[#D4AF37] via-[#F3D98B] to-[#F8E7B2]',
    valueColor: 'text-gradient-gold',
    badgeBg: 'bg-[#F3D98B]/14',
    badgeText: 'text-[#F3D98B]',
    badgeBorder: 'border-[#D4AF37]/45',
  },
};

export const TelemetryKpiCard: FC<TelemetryKpiCardProps> = ({
  title,
  value,
  subValue,
  icon: Icon,
  variant = 'primary',
  badge,
  progress,
  footer,
  isActive = false,
  onClick,
  className = '',
  'aria-label': ariaLabel,
}) => {
  const styles = VARIANT_CONFIG[variant];
  const isInteractive = Boolean(onClick);
  const badgeConfig = badge?.variant ? VARIANT_CONFIG[badge.variant] : styles;

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (isInteractive && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick?.();
    }
  };

  const renderBadgeIcon = () => {
    if (badge?.icon) {
      const BadgeCustomIcon = badge.icon;
      return <BadgeCustomIcon className="h-3 w-3 shrink-0" />;
    }
    if (badge?.isLive) {
      return (
        <span className="relative flex h-2 w-2 shrink-0">
          <span
            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
            style={{ backgroundColor: badgeConfig.laserColor }}
          />
          <span
            className="relative inline-flex rounded-full h-2 w-2"
            style={{ backgroundColor: badgeConfig.laserColor }}
          />
        </span>
      );
    }
    if (badge?.trend === 'up') return <TrendingUp className="h-3 w-3 shrink-0" />;
    if (badge?.trend === 'down') return <TrendingDown className="h-3 w-3 shrink-0" />;
    if (badge?.trend === 'neutral') return <Minus className="h-3 w-3 shrink-0" />;
    return null;
  };

  return (
    <div
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      aria-pressed={isInteractive ? isActive : undefined}
      aria-label={ariaLabel || title}
      className={`group relative overflow-hidden rounded-[18px] p-4 sm:p-5 select-none text-start ${
        variant === 'gold' ? 'surface-card-gold' : 'surface-card'
      } ${
        isInteractive
          ? 'cursor-pointer hover-elevate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050914]'
          : ''
      } ${isActive ? styles.activeBorder : styles.hoverBorder} transition-all duration-200 ${className}`}
    >
      {/* Top Specular Beam */}
      <div className="absolute top-0 inset-x-0 h-[1.5px] overflow-hidden pointer-events-none">
        <div
          className="h-full w-full opacity-65 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${styles.laserColor} 50%, transparent 100%)`,
          }}
        />
      </div>

      {/* Top Row */}
      <div className="relative flex items-center justify-between gap-2 z-10">
        <div
          className={`h-10 w-10 rounded-xl bg-gradient-to-br ${styles.iconGradient} border ${styles.iconBorder} ${styles.iconColor} flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]`}
        >
          <Icon className="h-5 w-5" />
        </div>

        {badge && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg ${badgeConfig.badgeBg} border ${badgeConfig.badgeBorder} px-2.5 py-0.5 text-[11px] font-bold ${badgeConfig.badgeText} num-mono`}
          >
            {renderBadgeIcon()}
            <span>{badge.text}</span>
          </span>
        )}
      </div>

      {/* Metric */}
      <div className="relative mt-3.5 z-10">
        <span className="eyebrow-latin text-[11px] font-bold text-[#94A3B8] block">{title}</span>
        <div className="flex items-baseline justify-between mt-1.5 gap-2 flex-wrap">
          <LtrNumber
            variant="display"
            className={`text-2xl sm:text-3xl font-extrabold leading-none ${styles.valueColor}`}
          >
            {value}
          </LtrNumber>
          {subValue && (
            <span className="px-2 py-0.5 rounded-md bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] text-[11px] font-semibold text-[#94A3B8] num-mono">
              {subValue}
            </span>
          )}
        </div>
      </div>

      {/* Precision Telemetry Gauge */}
      {progress && (
        <div className="relative mt-3.5 z-10">
          <div className="h-2 w-full rounded-full bg-[#050914] p-[1.5px] border border-[rgba(255,255,255,0.08)] overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${progress.color || styles.progressFill} transition-all duration-500`}
              style={{ width: `${Math.min(Math.max(progress.value, 0), 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer */}
      {footer && (
        <div className="relative mt-3.5 pt-2.5 border-t border-[rgba(255,255,255,0.08)] flex items-center justify-between text-xs z-10">
          <span className="text-[#94A3B8] font-medium flex items-center gap-1.5">
            {footer.icon && <footer.icon className="h-3.5 w-3.5 text-[#64748B]" />}
            {footer.label}
          </span>
          <span className="num-mono font-bold text-[#F8FAFC]">{footer.value}</span>
        </div>
      )}
    </div>
  );
};

export default memo(TelemetryKpiCard);
