import type { FC } from 'react';

export interface ScrollHorizonDividerProps {
  variant?: 'sky' | 'gold';
  className?: string;
}

export const ScrollHorizonDivider: FC<ScrollHorizonDividerProps> = ({
  variant = 'sky',
  className = '',
}) => {
  const gradient =
    variant === 'gold'
      ? 'linear-gradient(90deg, transparent 0%, rgba(212,175,55,0.22) 22%, rgba(243,217,139,0.68) 50%, rgba(212,175,55,0.22) 78%, transparent 100%)'
      : 'linear-gradient(90deg, transparent 0%, rgba(24,138,194,0.24) 22%, rgba(56,189,248,0.62) 50%, rgba(24,138,194,0.24) 78%, transparent 100%)';

  return (
    <div
      aria-hidden="true"
      className={`h-px w-full ${className}`}
      style={{ background: gradient }}
    />
  );
};

export default ScrollHorizonDivider;
