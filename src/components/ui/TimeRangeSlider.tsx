import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronDown, Clock } from 'lucide-react';
import LtrNumber from './LtrNumber';

type TimeRangeSliderProps = {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  disabled?: boolean;
};

const totalMinutes = 24 * 60;
const clamp = (val: number) => Math.max(0, Math.min(totalMinutes - 1, val));

const TimeRangeSlider: React.FC<TimeRangeSliderProps> = ({
  from,
  to,
  onChange,
  disabled = false,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState<'from' | 'to' | null>(null);

  const toMinutes = (time: string): number => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };

  const toTime = (minutes: number): string => {
    const wrapped = ((minutes % 1440) + 1440) % 1440;
    const h = Math.floor(wrapped / 60);
    const m = wrapped % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const fromMinutes = toMinutes(from);
  const toMinutesVal = toMinutes(to);

  const fromPercent = (fromMinutes / totalMinutes) * 100;
  const toPercent = (toMinutesVal / totalMinutes) * 100;

  const handleMouseDown = (handle: 'from' | 'to') => (e: React.MouseEvent) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragging(handle);
  };

  const handleTouchStart = (handle: 'from' | 'to') => (e: React.TouchEvent) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragging(handle);
  };

  const getClientX = (e: MouseEvent | TouchEvent): number => {
    if ('touches' in e) return e.touches[0].clientX;
    return e.clientX;
  };

  const handleMove = useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (!isDragging || !trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const clientX = getClientX(e);
      const percent = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const minutes = Math.round((percent / 100) * totalMinutes);
      const clampedMinutes = clamp(minutes);
      const newTime = toTime(clampedMinutes);

      if (isDragging === 'from') {
        onChange(newTime, to);
      } else {
        onChange(from, newTime);
      }
    },
    [isDragging, from, to, onChange]
  );

  const handleEnd = useCallback(() => {
    setIsDragging(null);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);
      window.addEventListener('touchmove', handleMove, { passive: false });
      window.addEventListener('touchend', handleEnd);
      return () => {
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleEnd);
        window.removeEventListener('touchmove', handleMove);
        window.removeEventListener('touchend', handleEnd);
      };
    }
  }, [isDragging, handleMove, handleEnd]);

  const handleTrackClick = (e: React.MouseEvent) => {
    if (disabled) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const percent = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const minutes = Math.round((percent / 100) * totalMinutes);
    const clampedMinutes = clamp(minutes);
    const newTime = toTime(clampedMinutes);

    const currentFrom = toMinutes(from);
    const currentTo = toMinutes(to);
    const distFrom = Math.abs(clampedMinutes - currentFrom);
    const distTo = Math.abs(clampedMinutes - currentTo);

    if (distFrom <= distTo) {
      onChange(newTime, to);
    } else {
      onChange(from, newTime);
    }
  };

  const renderFilledSegments = () => {
    if (fromPercent <= toPercent) {
      return (
        <div
          className="absolute h-full rounded-full bg-brand-gradient pointer-events-none"
          style={{ left: `${fromPercent}%`, width: `${toPercent - fromPercent}%` }}
        />
      );
    }
    return (
      <>
        <div
          className="absolute h-full rounded-s-full bg-brand-gradient pointer-events-none"
          style={{ left: `${fromPercent}%`, width: `${100 - fromPercent}%` }}
        />
        <div
          className="absolute h-full rounded-e-full bg-brand-gradient pointer-events-none"
          style={{ left: '0%', width: `${toPercent}%` }}
        />
      </>
    );
  };

  return (
    <div dir="ltr" className="w-full select-none">
      <div className="flex justify-between text-xs font-bold text-[#7DD3FC] mb-2">
        <LtrNumber variant="mono">{from}</LtrNumber>
        <LtrNumber variant="mono">{to}</LtrNumber>
      </div>

      <div
        ref={trackRef}
        className="relative h-2 w-full rounded-full bg-[#050914] border border-[rgba(255,255,255,0.10)] cursor-pointer touch-none"
        onClick={handleTrackClick}
      >
        {renderFilledSegments()}

        <div
          className={`absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white border-[2.5px] border-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.45)] transition-transform ${
            disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
          }`}
          style={{ left: `calc(${fromPercent}% - 10px)` }}
          onMouseDown={handleMouseDown('from')}
          onTouchStart={handleTouchStart('from')}
        />

        <div
          className={`absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white border-[2.5px] border-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.45)] transition-transform ${
            disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
          }`}
          style={{ left: `calc(${toPercent}% - 10px)` }}
          onMouseDown={handleMouseDown('to')}
          onTouchStart={handleTouchStart('to')}
        />
      </div>

      <div className="flex justify-between text-[10px] font-semibold text-[#94A3B8] mt-1.5 num-mono">
        <span>00:00</span>
        <span>12:00</span>
        <span>24:00</span>
      </div>
    </div>
  );
};

type TimeRangePickerProps = {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
};

const TimeRangePicker: React.FC<TimeRangePickerProps> = ({
  from,
  to,
  onChange,
  disabled = false,
  compact = true,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!compact) {
    return (
      <div className={className}>
        <TimeRangeSlider from={from} to={to} onChange={onChange} disabled={disabled} />
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        aria-expanded={isOpen}
        className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#F8FAFC] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all hover:border-[rgba(56,189,248,0.45)] focus-visible:border-[#38BDF8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/40 ${
          disabled ? 'opacity-45 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#38BDF8]" />
          <LtrNumber variant="mono">
            {from} – {to}
          </LtrNumber>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[#94A3B8] transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-2 inset-s-0 w-72 glass-bezel rounded-[18px]">
          <div className="glass-obsidian rounded-[17px] p-4 shadow-[0_24px_48px_rgba(4,8,19,0.85)]">
            <TimeRangeSlider
              from={from}
              to={to}
              onChange={(newFrom, newTo) => onChange(newFrom, newTo)}
              disabled={disabled}
            />
            <div className="mt-3.5 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="btn-primary rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimeRangePicker;
