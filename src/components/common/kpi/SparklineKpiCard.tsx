import { memo, useId, type FC, type ReactNode, type ComponentType, type KeyboardEvent } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import LtrNumber from '../../ui/LtrNumber';

export type SparklineVariant =
  | 'primary'
  | 'secondary'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'gold'
  | 'purple'
  | 'blue';

export type SparklineDataPoint = {
  value?: number;
  label?: string;
  [key: string]: string | number | undefined;
};

export type SparklineKpiCardProps = {
  title: string;
  value: string | number;
  change?: string;
  changeTrend?: 'up' | 'down' | 'neutral';
  changeLabel?: string;
  subValue?: string | ReactNode;
  icon: ComponentType<{ className?: string }>;
  variant?: SparklineVariant;
  data: SparklineDataPoint[] | number[];
  dataKey?: string;
  formatTooltip?: (val: number) => string;
  height?: number;
  onClick?: () => void;
  className?: string;
  'aria-label'?: string;
};

type VariantStyle = {
  gradientStop: string;
  strokeColor: string;
  laserColor: string;
  iconBg: string;
  iconBorder: string;
  iconColor: string;
  hoverBorder: string;
  surfaceClass: string;
};

const OCEAN_SKY_VARIANT: VariantStyle = {
  gradientStop: '#38BDF8',
  strokeColor: '#38BDF8',
  laserColor: '#38BDF8',
  iconBg: 'bg-[#188AC2]/14',
  iconBorder: 'border-[#38BDF8]/30',
  iconColor: 'text-[#7DD3FC]',
  hoverBorder: 'hover:border-[#38BDF8]/45',
  surfaceClass: 'surface-card',
};

const VARIANT_CONFIG: Record<SparklineVariant, VariantStyle> = {
  primary: OCEAN_SKY_VARIANT,
  blue: OCEAN_SKY_VARIANT,
  purple: OCEAN_SKY_VARIANT, // Remapped from banned AI purple to Ocean/Sky per DESIGN.md v3.0
  secondary: {
    gradientStop: '#14B8A6',
    strokeColor: '#14B8A6',
    laserColor: '#14B8A6',
    iconBg: 'bg-[#14B8A6]/14',
    iconBorder: 'border-[#14B8A6]/30',
    iconColor: 'text-[#5EEAD4]',
    hoverBorder: 'hover:border-[#14B8A6]/45',
    surfaceClass: 'surface-card',
  },
  emerald: {
    gradientStop: '#34D399',
    strokeColor: '#34D399',
    laserColor: '#34D399',
    iconBg: 'bg-[#34D399]/14',
    iconBorder: 'border-[#34D399]/30',
    iconColor: 'text-[#34D399]',
    hoverBorder: 'hover:border-[#34D399]/45',
    surfaceClass: 'surface-card',
  },
  amber: {
    gradientStop: '#FBBF24',
    strokeColor: '#FBBF24',
    laserColor: '#FBBF24',
    iconBg: 'bg-[#FBBF24]/14',
    iconBorder: 'border-[#FBBF24]/30',
    iconColor: 'text-[#FBBF24]',
    hoverBorder: 'hover:border-[#FBBF24]/45',
    surfaceClass: 'surface-card',
  },
  gold: {
    gradientStop: '#F3D98B',
    strokeColor: '#F3D98B',
    laserColor: '#D4AF37',
    iconBg: 'bg-[#F3D98B]/14',
    iconBorder: 'border-[#D4AF37]/45',
    iconColor: 'text-[#F3D98B]',
    hoverBorder: 'hover:border-[#F3D98B]/60',
    surfaceClass: 'surface-card-gold',
  },
  rose: {
    gradientStop: '#F43F5E',
    strokeColor: '#F43F5E',
    laserColor: '#F43F5E',
    iconBg: 'bg-[#F43F5E]/14',
    iconBorder: 'border-[#F43F5E]/30',
    iconColor: 'text-[#FDA4AF]',
    hoverBorder: 'hover:border-[#F43F5E]/45',
    surfaceClass: 'surface-card',
  },
};

export const SparklineKpiCard: FC<SparklineKpiCardProps> = ({
  title,
  value,
  change,
  changeTrend = 'up',
  changeLabel,
  subValue,
  icon: Icon,
  variant = 'primary',
  data,
  dataKey = 'value',
  formatTooltip,
  height = 54,
  onClick,
  className = '',
  'aria-label': ariaLabel,
}) => {
  const chartId = useId().replace(/:/g, '');
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.primary;
  const isInteractive = Boolean(onClick);

  const normalizedData: SparklineDataPoint[] = Array.isArray(data)
    ? data.map((item, index) => {
        if (typeof item === 'number') {
          return { value: item, label: `Point ${index + 1}` };
        }
        const rawValue = item[dataKey] ?? item.value ?? 0;
        return {
          ...item,
          value: typeof rawValue === 'number' ? rawValue : Number(rawValue) || 0,
        };
      })
    : [];

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (isInteractive && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick?.();
    }
  };

  const renderTrendIcon = () => {
    if (changeTrend === 'up') return <TrendingUp className="h-3 w-3 shrink-0" />;
    if (changeTrend === 'down') return <TrendingDown className="h-3 w-3 shrink-0" />;
    return <Minus className="h-3 w-3 shrink-0" />;
  };

  const getTrendBadgeClasses = () => {
    if (changeTrend === 'up') {
      return 'text-[#5EEAD4] bg-[#14B8A6]/14 border-[#14B8A6]/30';
    }
    if (changeTrend === 'down') {
      return 'text-[#FDA4AF] bg-[#F43F5E]/14 border-[#F43F5E]/30';
    }
    return 'text-[#94A3B8] bg-[rgba(255,255,255,0.05)] border-[rgba(255,255,255,0.10)]';
  };

  return (
    <div
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      aria-label={ariaLabel || title}
      className={`group relative flex flex-col justify-between rounded-[20px] p-5 transition-all duration-300 select-none overflow-hidden ${config.surfaceClass} ${
        isInteractive
          ? 'cursor-pointer hover-elevate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]'
          : ''
      } ${config.hoverBorder} ${className}`}
    >
      {/* Top Specular Hairline */}
      <div className="absolute top-0 inset-x-0 h-[1.5px] overflow-hidden pointer-events-none">
        <div
          className="h-full w-full opacity-70 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${config.laserColor} 50%, transparent 100%)`,
          }}
        />
      </div>

      {/* Row 1: Label & Icon */}
      <div className="relative flex items-center justify-between gap-2 z-10">
        <span className="text-xs font-bold text-[#94A3B8] truncate">{title}</span>
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${config.iconBg} ${config.iconBorder} ${config.iconColor} transition-transform duration-300 group-hover:scale-105 shrink-0`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>

      {/* Row 2: Value & Delta Tag */}
      <div className="relative mt-3.5 z-10">
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <LtrNumber
            variant="display"
            className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] leading-none"
          >
            {value}
          </LtrNumber>
          {change && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold border px-2 py-0.5 rounded-lg ${getTrendBadgeClasses()}`}
            >
              {renderTrendIcon()}
              <LtrNumber variant="mono">{change}</LtrNumber>
              {changeLabel && (
                <span className="text-[10px] opacity-80 font-normal ms-0.5">{changeLabel}</span>
              )}
            </span>
          )}
        </div>

        {subValue && (
          <p className="mt-1.5 text-xs font-medium text-[#94A3B8] truncate">{subValue}</p>
        )}
      </div>

      {/* Row 3: Sparkline Micro Chart */}
      <div className="relative mt-3 w-full pt-1 z-10" style={{ height: `${height}px` }}>
        {normalizedData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={normalizedData} margin={{ top: 3, right: 2, left: 2, bottom: 0 }}>
              <defs>
                <linearGradient id={`grad-${chartId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={config.gradientStop} stopOpacity={0.4} />
                  <stop offset="65%" stopColor={config.gradientStop} stopOpacity={0.1} />
                  <stop offset="100%" stopColor={config.gradientStop} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <Tooltip
                cursor={{ stroke: config.gradientStop, strokeWidth: 1.5, strokeDasharray: '2 2' }}
                contentStyle={{
                  backgroundColor: 'rgba(10, 17, 36, 0.96)',
                  backdropFilter: 'blur(12px)',
                  borderColor: 'rgba(255, 255, 255, 0.14)',
                  borderRadius: '12px',
                  padding: '6px 12px',
                  fontSize: '11px',
                  fontWeight: '700',
                  color: '#F8FAFC',
                  boxShadow: '0 12px 30px rgba(4, 8, 19, 0.6)',
                }}
                formatter={(val: unknown) => [
                  formatTooltip ? formatTooltip(Number(val || 0)) : String(val),
                  title,
                ]}
                labelStyle={{ display: 'none' }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={config.strokeColor}
                strokeWidth={2}
                fill={`url(#grad-${chartId})`}
                dot={false}
                isAnimationActive={true}
                animationDuration={900}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full flex items-center justify-center border-t border-dashed border-[rgba(255,255,255,0.08)]">
            <span className="text-[10px] text-[#64748B] num-mono">No telemetry data</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default memo(SparklineKpiCard);
