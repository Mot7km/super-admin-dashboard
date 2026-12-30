import type { ComponentType } from 'react';

type TabItem<Key extends string> = {
  key: Key;
  label: string;
  icon?: ComponentType<{ className?: string }>;
  disabled?: boolean;
};

type TabsProps<Key extends string> = {
  items: Array<TabItem<Key>>;
  activeKey: Key;
  onChange: (key: Key) => void;
  className?: string;
};

const Tabs = <Key extends string>({
  items,
  activeKey,
  onChange,
  className = '',
}: TabsProps<Key>) => (
  <div
    className={`flex items-center gap-1.5 sm:gap-2 border-b border-[rgba(255,255,255,0.08)] pb-2.5 overflow-x-auto hide-scrollbar mobile-scroll-snap ${className}`}
  >
    {items.map(({ key, label, icon: Icon, disabled }) => {
      const isActive = activeKey === key;
      return (
        <button
          key={key}
          type="button"
          onClick={() => !disabled && onChange(key)}
          disabled={disabled}
          className={`flex min-h-[42px] items-center gap-2 shrink-0 rounded-xl px-3.5 sm:px-4 py-2 text-xs font-bold transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050914] ${
            isActive
              ? 'btn-primary text-white'
              : 'eyebrow-pill text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[rgba(255,255,255,0.08)]'
          } ${disabled ? 'cursor-not-allowed opacity-45 pointer-events-none' : ''}`}
        >
          {Icon && <Icon className="h-4 w-4 shrink-0" />}
          <span>{label}</span>
        </button>
      );
    })}
  </div>
);

export default Tabs;
