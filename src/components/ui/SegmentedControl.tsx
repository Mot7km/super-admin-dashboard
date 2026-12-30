import type { ReactNode } from 'react';

type SegmentedControlOption<Value extends string> = {
  value: Value;
  label: string;
  icon?: ReactNode;
};

type SegmentedControlProps<Value extends string> = {
  options: Array<SegmentedControlOption<Value>>;
  selectedValue: Value;
  onChange: (value: Value) => void;
  className?: string;
};

const SegmentedControl = <Value extends string>({
  options,
  selectedValue,
  onChange,
  className = '',
}: SegmentedControlProps<Value>) => (
  <div
    className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-[rgba(255,255,255,0.10)] bg-[#060B18] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${className}`}
  >
    {options.map((option) => {
      const isSelected = selectedValue === option.value;
      return (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
            isSelected
              ? 'bg-gradient-to-r from-[#106BA3] to-[#188AC2] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_rgba(16,107,163,0.35)]'
              : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[rgba(255,255,255,0.06)]'
          }`}
        >
          {option.icon}
          <span>{option.label}</span>
        </button>
      );
    })}
  </div>
);

export default SegmentedControl;
