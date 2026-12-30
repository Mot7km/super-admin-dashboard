import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface DropdownMenuProps {
  trigger: ReactNode;
  items: DropdownMenuItem[];
  align?: 'start' | 'end';
  header?: ReactNode;
}

export function DropdownMenu({
  trigger,
  items,
  align = 'end',
  header,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-flex">
      <div onClick={() => setOpen((prev) => !prev)}>{trigger}</div>

      {open && (
        <div
          role="menu"
          className={`absolute top-full mt-2 z-50 min-w-52 glass-bezel rounded-[15px] ${
            align === 'end' ? 'inset-e-0' : 'inset-s-0'
          }`}
        >
          <div className="glass-obsidian rounded-[14px] p-1.5 shadow-[0_20px_44px_rgba(4,8,19,0.82)]">
            {header && (
              <div className="px-2.5 py-2 mb-1 border-b border-[rgba(255,255,255,0.08)]">
                {header}
              </div>
            )}
            <div className="space-y-0.5">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    setOpen(false);
                    item.onClick();
                  }}
                  className={`flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-start transition-colors cursor-pointer disabled:opacity-45 ${
                    item.danger
                      ? 'text-[#FDA4AF] hover:bg-[#F43F5E]/15'
                      : 'text-[#CBD5E1] hover:bg-[rgba(255,255,255,0.07)] hover:text-[#F8FAFC]'
                  }`}
                >
                  {item.icon && <span className="shrink-0 opacity-85">{item.icon}</span>}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
