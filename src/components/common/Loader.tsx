import type { FC } from 'react';

export type LoaderMode = 'spinner' | 'fullscreen' | 'overlay';

export interface LoaderProps {
  mode?: LoaderMode;
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'page' | 'section' | 'action';
  text?: string;
  className?: string;
}

export const Loader: FC<LoaderProps> = ({
  mode = 'spinner',
  fullScreen = false,
  size = 'md',
  variant = 'section',
  text,
  className = '',
}) => {
  const effectiveMode: LoaderMode = fullScreen ? 'fullscreen' : mode;

  const sizeClasses = {
    sm: 'h-5 w-5',
    md: 'h-10 w-10',
    lg: 'h-14 w-14',
  };

  const textClasses = {
    page: 'text-sm font-semibold',
    section: 'text-xs font-medium',
    action: 'text-[11px] font-medium',
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`relative ${sizeClasses[size]} ${className}`}
        role="status"
        aria-label={text || 'Loading'}
      >
        <div
          className="absolute inset-0 rounded-full animate-spin"
          style={{
            background:
              'conic-gradient(from 0deg, transparent, #106BA3, #38BDF8, transparent)',
            mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))',
            WebkitMask:
              'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))',
          }}
        />
        <div className="absolute inset-1 rounded-full bg-[#0A1124]" />
        <span className="sr-only">{text || 'Loading'}</span>
      </div>
      {text && (
        <p className={`animate-pulse text-[#CBD5E1] ${textClasses[variant]}`}>{text}</p>
      )}
    </div>
  );

  if (effectiveMode === 'overlay') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040813]/80 backdrop-blur-md">
        <div className="glass-bezel-sky rounded-[22px]">
          <div className="glass-obsidian rounded-[20.5px] px-8 py-7">{spinner}</div>
        </div>
      </div>
    );
  }

  if (effectiveMode === 'fullscreen') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050914]/85 backdrop-blur-md">
        {spinner}
      </div>
    );
  }

  return spinner;
};
