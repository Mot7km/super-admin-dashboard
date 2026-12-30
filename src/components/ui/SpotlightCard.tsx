import { useRef, type FC, type PointerEvent, type ReactNode } from 'react';

export type SpotlightCardVariant = 'default' | 'sky' | 'gold';

export interface SpotlightCardProps {
  children: ReactNode;
  variant?: SpotlightCardVariant;
  radiusClass?: string;
  innerRadiusClass?: string;
  className?: string;
  innerClassName?: string;
  onClick?: () => void;
}

const BEZEL_MAP: Record<SpotlightCardVariant, string> = {
  default: 'glass-bezel',
  sky: 'glass-bezel-sky',
  gold: 'glass-bezel-gold',
};

const SPOTLIGHT_COLOR: Record<SpotlightCardVariant, string> = {
  default: 'rgba(56, 189, 248, 0.12)',
  sky: 'rgba(56, 189, 248, 0.20)',
  gold: 'rgba(243, 217, 139, 0.22)',
};

export const SpotlightCard: FC<SpotlightCardProps> = ({
  children,
  variant = 'default',
  radiusClass = 'rounded-[20px]',
  innerRadiusClass = 'rounded-[18.5px]',
  className = '',
  innerClassName = '',
  onClick,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onClick={onClick}
      className={`group/spot relative ${BEZEL_MAP[variant]} ${radiusClass} ${className}`}
    >
      <div
        className={`relative h-full w-full overflow-hidden glass-obsidian ${innerRadiusClass} ${innerClassName}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
          style={{
            background: `radial-gradient(280px circle at var(--mx, 50%) var(--my, 0%), ${SPOTLIGHT_COLOR[variant]}, transparent 70%)`,
          }}
        />
        <div className="relative z-10 h-full">{children}</div>
      </div>
    </div>
  );
};

export default SpotlightCard;
