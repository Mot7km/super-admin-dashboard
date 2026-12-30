import type { FC } from 'react';

export interface Mot7kmBackgroundProps {
  className?: string;
}

export const Mot7kmBackground: FC<Mot7kmBackgroundProps> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050914] ${className}`}
  >
    {/* Restrained top Ocean-to-Sky directional studio light */}
    <div
      className="absolute inset-x-0 top-0 h-[420px]"
      style={{
        background:
          'radial-gradient(ellipse 70% 55% at 50% -10%, rgba(24, 138, 194, 0.16) 0%, rgba(16, 107, 163, 0.06) 45%, transparent 78%)',
      }}
    />
    {/* 80px radially-masked blueprint hairline grid */}
    <div className="absolute inset-0 bg-blueprint-radial" />
    {/* 2.5% zero-network SVG film grain */}
    <div className="absolute inset-0 bg-film-grain" />
  </div>
);

export default Mot7kmBackground;
