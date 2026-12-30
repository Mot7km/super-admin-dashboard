import { useState, useRef, useEffect, useCallback, type FC, type ComponentType, type MouseEvent } from 'react';
import { MoreHorizontal, MoreVertical } from 'lucide-react';
import { useTranslation } from '../../../../app/context/useTranslation';

export interface DataTableRowActionItem {
  id: string;
  label: string;
  icon?: ComponentType<{ className?: string }>;
  variant?: 'default' | 'danger' | 'warning' | 'success';
  disabled?: boolean;
  dividerBefore?: boolean;
  onClick: () => void;
}

export interface DataTableRowActionsProps {
  actions: DataTableRowActionItem[];
  triggerIcon?: 'horizontal' | 'vertical';
  triggerAriaLabel?: string;
  align?: 'auto' | 'start' | 'end';
}

export const DataTableRowActions: FC<DataTableRowActionsProps> = ({
  actions,
  triggerIcon = 'horizontal',
  triggerAriaLabel,
  align = 'auto',
}) => {
  const { isRtl } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleClickOutside = (e: globalThis.MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      if (!isOpen && buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        setOpenUpward(spaceBelow < 190);
      }
      setIsOpen((prev) => !prev);
    },
    [isOpen]
  );

  const handleActionClick = useCallback((e: MouseEvent, action: DataTableRowActionItem) => {
    e.stopPropagation();
    if (action.disabled) return;
    setIsOpen(false);
    action.onClick();
  }, []);

  const IconComponent = triggerIcon === 'vertical' ? MoreVertical : MoreHorizontal;

  const resolvedAlign = align === 'auto' ? 'end' : align;
  const alignClass = resolvedAlign === 'start' ? 'inset-s-0' : 'inset-e-0';
  const verticalPlacementClass = openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5';

  if (actions.length === 0) return null;

  return (
    <div className="relative inline-flex items-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={triggerAriaLabel || (isRtl ? 'خيارات إضافية' : 'Row actions')}
        className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
          isOpen
            ? 'border-[#38BDF8]/50 bg-[#106BA3]/20 text-[#7DD3FC]'
            : 'btn-secondary text-[#94A3B8]'
        }`}
      >
        <IconComponent className="h-4 w-4" />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          className={`absolute ${alignClass} ${verticalPlacementClass} min-w-[196px] glass-bezel rounded-[15px] z-40`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="glass-obsidian rounded-[14px] p-1.5 shadow-[0_20px_44px_rgba(4,8,19,0.85)]">
            {actions.map((action) => {
              const ItemIcon = action.icon;
              const variantClasses =
                action.variant === 'danger'
                  ? 'text-[#FDA4AF] hover:bg-[#F43F5E]/15 font-bold'
                  : action.variant === 'warning'
                    ? 'text-[#FBBF24] hover:bg-[#FBBF24]/15 font-bold'
                    : action.variant === 'success'
                      ? 'text-[#5EEAD4] hover:bg-[#14B8A6]/15 font-bold'
                      : 'text-[#CBD5E1] hover:bg-[rgba(255,255,255,0.07)] hover:text-[#F8FAFC] font-medium';

              return (
                <div key={action.id}>
                  {action.dividerBefore && (
                    <div
                      className="my-1 border-t border-[rgba(255,255,255,0.08)]"
                      role="separator"
                    />
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={action.disabled}
                    onClick={(e) => handleActionClick(e, action)}
                    className={`flex min-h-[36px] w-full text-start px-2.5 py-1.5 rounded-lg text-xs items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${variantClasses}`}
                  >
                    {ItemIcon && <ItemIcon className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">{action.label}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
