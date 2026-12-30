import { Check } from 'lucide-react';
import { type FC, type ReactNode, useId } from 'react';

type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string | ReactNode;
  disabled?: boolean;
  className?: string;
  id?: string;
};

const Checkbox: FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
  className = '',
  id,
}) => {
  const handleToggle = () => {
    if (!disabled) onChange(!checked);
  };

  const generatedId = useId();
  const checkboxId = id || generatedId;

  return (
    <div
      className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050914] ${
        checked
          ? 'border-[#38BDF8]/40 bg-[#106BA3]/12'
          : 'border-[rgba(255,255,255,0.12)] bg-[#0B1226]'
      } ${
        disabled
          ? 'opacity-45 cursor-not-allowed pointer-events-none'
          : 'cursor-pointer hover:border-[rgba(56,189,248,0.45)]'
      } ${className}`}
      onClick={handleToggle}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleToggle();
        }
      }}
      aria-disabled={disabled}
    >
      <label
        htmlFor={checkboxId}
        className={`text-xs sm:text-sm font-medium cursor-pointer select-none ${
          checked ? 'text-[#F8FAFC]' : 'text-[#CBD5E1]'
        }`}
      >
        {label}
      </label>

      <div className="relative flex items-center justify-center">
        <input
          id={checkboxId}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
          className="sr-only"
        />
        <div
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-200 ${
            checked
              ? 'border-[#38BDF8]/65 bg-gradient-to-br from-[#106BA3] to-[#188AC2] text-white shadow-[0_0_12px_rgba(56,189,248,0.3)]'
              : 'border-[rgba(255,255,255,0.22)] bg-[#050914]'
          }`}
          aria-hidden="true"
        >
          {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </div>
      </div>
    </div>
  );
};

export default Checkbox;
