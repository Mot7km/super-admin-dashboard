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
          relative flex items-center justify-between w-full rounded-xl
          border border-border bg-surface
          py-2.5 ${leftIcon ? 'ps-9' : 'ps-3.5'} pe-9
          text-xs sm:text-sm font-medium text-foreground
          shadow-2xs transition-colors
          hover:border-primary/50
          focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20
          ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}
        `}
      >
        {leftIcon && (
          <span className="absolute inset-s-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
            {leftIcon}
          </span>
        )}
        <span className="truncate">{displayLabel}</span>
        <span
          className={`absolute inset-e-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-transform duration-150 pointer-events-none ${
            isOpen ? 'rotate-180' : ''
          }`}
        >
          {rightIcon ?? <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-44 rounded-xl border border-border bg-surface py-1 shadow-xl"
        >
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
                      flex w-full items-center justify-between gap-2 px-3.5 py-2 text-start text-xs sm:text-sm font-medium cursor-pointer transition-colors
                      ${
                        isSelected
                          ? 'bg-primary/10 text-primary font-semibold'
                          : 'text-foreground hover:bg-surface-subtle'
                      }
                    `}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default Select;
