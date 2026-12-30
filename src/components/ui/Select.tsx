import { ChevronDown, Check } from 'lucide-react';
import { type FC, type ReactNode, useState, useRef, useEffect } from 'react';

export type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
  disabled?: boolean;
};

const Select: FC<SelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  leftIcon,
  rightIcon,
  className = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);
  const displayLabel = selectedOption?.label || placeholder;

  const toggleMenu = () => {
    if (!disabled) setIsOpen((prev) => !prev);
  };

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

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

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={toggleMenu}
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`
          relative flex min-h-[42px] items-center justify-between w-full rounded-xl
          border border-[rgba(255,255,255,0.14)] bg-[#0B1226]
          py-2 ${leftIcon ? 'ps-9' : 'ps-3.5'} pe-9
          text-xs sm:text-sm font-medium text-[#F8FAFC]
          shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors
          hover:border-[rgba(56,189,248,0.45)]
          focus-visible:border-[#38BDF8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050914]
          ${disabled ? 'opacity-45 cursor-not-allowed pointer-events-none' : 'cursor-pointer'}
        `}
      >
        {leftIcon && (
          <span className="absolute inset-s-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none">
            {leftIcon}
          </span>
        )}
        <span className="truncate">{displayLabel}</span>
        <span
          className={`absolute inset-e-3 top-1/2 -translate-y-1/2 text-[#94A3B8] transition-transform duration-150 pointer-events-none ${
            isOpen ? 'rotate-180 text-[#38BDF8]' : ''
          }`}
        >
          {rightIcon ?? <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-44 glass-bezel rounded-[14px]"
        >
          <div className="glass-obsidian rounded-[13px] py-1.5 shadow-[0_20px_44px_rgba(4,8,19,0.82)]">
            <ul className="max-h-60 overflow-auto py-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(opt.value)}
                      className={`
                        flex min-h-[38px] w-full items-center justify-between gap-2 px-3.5 py-2 text-start text-xs sm:text-sm font-medium cursor-pointer transition-colors
                        ${
                          isSelected
                            ? 'bg-[#188AC2]/18 text-[#7DD3FC] font-semibold'
                            : 'text-[#CBD5E1] hover:bg-[rgba(255,255,255,0.06)] hover:text-[#F8FAFC]'
                        }
                      `}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default Select;
