import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { type FC, useState, useRef, useEffect } from 'react';
import LtrNumber from './LtrNumber';

export type DateRange = {
  start: Date | null;
  end: Date | null;
};

type DateRangePickerProps = {
  value: DateRange;
  onChange: (range: DateRange) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const formatDateShort = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const formatDateFull = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

const DateRangePicker: FC<DateRangePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date range',
  className = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    if (value.start) return new Date(value.start.getFullYear(), value.start.getMonth(), 1);
    return new Date();
  });
  const [tempRange, setTempRange] = useState<DateRange>({ start: null, end: null });
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleOpen = () => {
    if (disabled) return;
    if (!isOpen) {
      setTempRange({
        start: value.start ? new Date(value.start) : null,
        end: value.end ? new Date(value.end) : null,
      });
    }
    setIsOpen((prev) => !prev);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange({ start: null, end: null });
    setTempRange({ start: null, end: null });
    setIsOpen(false);
  };

  const goToPrevMonth = () => {
    setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1));
  };
  const goToNextMonth = () => {
    setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1));
  };

  const handleDayClick = (day: Date) => {
    if (tempRange.start && tempRange.end) {
      setTempRange({ start: day, end: null });
      return;
    }
    if (!tempRange.start) {
      setTempRange({ start: day, end: null });
    } else if (!tempRange.end) {
      const nextRange =
        day < tempRange.start
          ? { start: day, end: tempRange.start }
          : { start: tempRange.start, end: day };
      setTempRange(nextRange);
      onChange(nextRange);
      setIsOpen(false);
    }
  };

  const handleDayHover = (day: Date) => {
    if (tempRange.start && !tempRange.end) {
      setHoverDate(day);
    }
  };

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = [];
  const prevMonthDays = getDaysInMonth(year, month - 1);
  for (let i = firstDay - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthDays - i);
    days.push({ date: d, isOtherMonth: true });
  }
  for (let i = 1; i <= daysInMonth; i++) {
    const d = new Date(year, month, i);
    days.push({ date: d, isOtherMonth: false });
  }
  const remaining = 42 - days.length;
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(year, month + 1, i);
    days.push({ date: d, isOtherMonth: true });
  }

  const isSelected = (date: Date) => {
    if (tempRange.start && isSameDay(date, tempRange.start)) return 'start';
    if (tempRange.end && isSameDay(date, tempRange.end)) return 'end';
    return false;
  };

  const isInRange = (date: Date) => {
    if (!tempRange.start || !tempRange.end) return false;
    return date > tempRange.start && date < tempRange.end;
  };

  const isHovered = (date: Date) => {
    if (!tempRange.start || tempRange.end || !hoverDate) return false;
    const start = tempRange.start;
    return (date > start && date <= hoverDate) || (date < start && date >= hoverDate);
  };

  const displayText = (() => {
    if (value.start && value.end) {
      const s = value.start;
      const e = value.end;
      const sameYear = s.getFullYear() === e.getFullYear();
      const sameMonth = s.getMonth() === e.getMonth();
      const sameDay = isSameDay(s, e);
      if (sameDay) return formatDateFull(s);
      if (sameMonth && sameYear) return `${formatDateShort(s)} – ${e.getDate()}, ${s.getFullYear()}`;
      if (sameYear) return `${formatDateShort(s)} – ${formatDateShort(e)}, ${s.getFullYear()}`;
      return `${formatDateFull(s)} – ${formatDateFull(e)}`;
    }
    if (value.start) return `${formatDateFull(value.start)} – ...`;
    return placeholder;
  })();

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={toggleOpen}
        disabled={disabled}
        aria-expanded={isOpen}
        className={`relative flex min-h-[42px] w-full items-center justify-between rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] py-2 ps-10 pe-9 text-xs sm:text-sm font-medium text-[#F8FAFC] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all hover:border-[rgba(56,189,248,0.45)] focus-visible:border-[#38BDF8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050914] ${
          disabled ? 'opacity-45 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
        }`}
      >
        <span className="absolute inset-s-3.5 top-1/2 -translate-y-1/2 text-[#38BDF8] pointer-events-none">
          <Calendar className="h-4 w-4" />
        </span>

        <span className={`truncate ${value.start ? 'text-[#F8FAFC]' : 'text-[#94A3B8]'}`}>
          {value.start ? <LtrNumber variant="mono">{displayText}</LtrNumber> : displayText}
        </span>

        {value.start && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear date range"
            className="absolute inset-e-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-md text-[#94A3B8] hover:bg-[rgba(255,255,255,0.08)] hover:text-[#F8FAFC] cursor-pointer"
            onClick={handleClear}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleClear(e as unknown as React.MouseEvent);
              }
            }}
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-2 inset-s-0 min-w-[296px] max-w-sm glass-bezel rounded-[18px]">
          <div className="glass-obsidian rounded-[17px] p-4 shadow-[0_24px_48px_rgba(4,8,19,0.85)]">
            {/* Month navigation */}
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={goToPrevMonth}
                className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4 text-[#CBD5E1]" />
              </button>
              <span className="text-xs sm:text-sm font-bold text-[#F8FAFC]">
                {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </span>
              <button
                type="button"
                onClick={goToNextMonth}
                className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4 text-[#CBD5E1]" />
              </button>
            </div>

            {/* Weekdays */}
            <div className="grid grid-cols-7 gap-0.5 mb-1.5">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                <div key={day} className="text-center text-[11px] font-bold text-[#94A3B8] py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {days.map(({ date, isOtherMonth }) => {
                const day = date.getDate();
                const selected = isSelected(date);
                const inRange = isInRange(date);
                const hovered = isHovered(date);
                const isToday = isSameDay(date, today);

                let bgColor = 'hover:bg-[rgba(255,255,255,0.08)] rounded-lg';
                let textColor = isOtherMonth ? 'text-[#64748B]/55' : 'text-[#CBD5E1]';
                let zIndex = '';

                if (selected === 'start' || selected === 'end') {
                  bgColor =
                    'bg-gradient-to-br from-[#106BA3] to-[#188AC2] border border-[#38BDF8]/50 rounded-full shadow-[0_0_12px_rgba(56,189,248,0.35)]';
                  textColor = 'text-white font-bold';
                  zIndex = 'z-10';
                } else if (inRange || hovered) {
                  bgColor = 'bg-[#106BA3]/22 hover:bg-[#106BA3]/32 rounded-md';
                  textColor = 'text-[#F8FAFC]';
                }

                if (isToday && !selected) {
                  textColor = 'text-[#38BDF8] font-bold';
                }

                return (
                  <button
                    key={date.toISOString()}
                    type="button"
                    onClick={() => handleDayClick(date)}
                    onMouseEnter={() => handleDayHover(date)}
                    onMouseLeave={() => setHoverDate(null)}
                    className={`relative h-9 w-full flex items-center justify-center text-xs num-mono transition-colors cursor-pointer ${bgColor} ${textColor} ${zIndex} hover:z-10`}
                    disabled={disabled}
                  >
                    {day}
                    {isToday && !selected && (
                      <span className="absolute bottom-1 inset-x-0 mx-auto w-1 h-1 bg-[#38BDF8] rounded-full shadow-[0_0_6px_#38BDF8]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex justify-end mt-3 pt-2.5 border-t border-[rgba(255,255,255,0.08)]">
              <button
                type="button"
                onClick={() => {
                  onChange({ start: null, end: null });
                  setTempRange({ start: null, end: null });
                  setIsOpen(false);
                }}
                className="btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DateRangePicker;
