import { useState, useEffect, memo, type FC, type ComponentType } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from '../../../app/context/useTranslation';
import LtrNumber from '../ui/LtrNumber';

export interface SidebarSubItemConfig {
  to: string;
  labelKey: string;
  icon: ComponentType<{ className?: string }>;
  badge?: string;
  badgeVariant?: 'primary' | 'warning' | 'error' | 'success';
}

export interface SidebarNavCollapsibleProps {
  id: string;
  labelKey: string;
  icon: ComponentType<{ className?: string }>;
  items: SidebarSubItemConfig[];
  isCollapsed: boolean;
  badge?: string;
  badgeVariant?: 'primary' | 'warning' | 'error' | 'success';
  onItemClick?: () => void;
  defaultOpen?: boolean;
}

export const SidebarNavCollapsible: FC<SidebarNavCollapsibleProps> = memo(
  ({
    id,
    labelKey,
    icon: Icon,
    items,
    isCollapsed,
    badge,
    badgeVariant = 'primary',
    onItemClick,
    defaultOpen,
  }) => {
    const { t, isRtl } = useTranslation();
    const location = useLocation();

    const isAnyChildActive =
      items.some(
        (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
      ) ||
      location.pathname === `/${id}` ||
      location.pathname.startsWith(`/${id}/`);

    const isChildActive = (itemTo: string) => {
      if (location.pathname === itemTo || location.pathname.startsWith(`${itemTo}/`)) {
        return true;
      }
      if (location.pathname === `/${id}` && itemTo === `/${id}/overview`) {
        return true;
      }
      return false;
    };

    const [isOpen, setIsOpen] = useState<boolean>(() => {
      if (defaultOpen !== undefined) return defaultOpen;
      return isAnyChildActive || false;
    });

    useEffect(() => {
      if (isAnyChildActive) {
        setIsOpen(true);
      }
    }, [isAnyChildActive]);

    const renderBadge = (
      badgeText?: string,
      variant: 'primary' | 'warning' | 'error' | 'success' = 'primary'
    ) => {
      if (!badgeText) return null;
      const colorClasses = {
        primary: 'bg-[#38BDF8]/14 text-[#7DD3FC] border border-[#38BDF8]/30',
        warning: 'bg-[#F3D98B]/14 text-[#F3D98B] border border-[#D4AF37]/35',
        error: 'bg-[#F43F5E]/15 text-[#FDA4AF] border border-[#F43F5E]/35',
        success: 'bg-[#14B8A6]/15 text-[#5EEAD4] border border-[#14B8A6]/35',
      }[variant];

      return (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold rounded-md shrink-0 ${colorClasses}`}
        >
          {variant === 'success' && (
            <span className="h-1.5 w-1.5 rounded-full bg-[#14B8A6] animate-pulse" />
          )}
          <LtrNumber variant="mono">{badgeText}</LtrNumber>
        </span>
      );
    };

    const groupLabel = t(labelKey);
    const contentId = `nav-collapsible-${id}`;

    return (
      <div className="flex flex-col gap-1.5 w-full" role="group" aria-label={groupLabel}>
        {/* Group Header Button */}
        <div className="relative group">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-controls={contentId}
            title={isCollapsed ? groupLabel : undefined}
            className={`relative flex min-h-[38px] items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-all duration-200 cursor-pointer w-full text-start outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
              isCollapsed ? 'justify-center px-0' : ''
            } ${
              isAnyChildActive
                ? 'bg-[#106BA3]/16 text-[#7DD3FC] border border-[#38BDF8]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]'
                : 'text-[#94A3B8] hover:bg-[rgba(255,255,255,0.05)] hover:text-[#F8FAFC] border border-transparent'
            }`}
          >
            {isAnyChildActive && (
              <span className="absolute inset-y-1.5 w-1 rounded-e-full bg-brand-gradient inset-s-0 shadow-[0_0_8px_rgba(56,189,248,0.75)]" />
            )}

            <div className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                  isAnyChildActive ? 'text-[#38BDF8]' : 'text-[#94A3B8] group-hover:text-[#F8FAFC]'
                }`}
              />
              {!isCollapsed && <span className="truncate">{groupLabel}</span>}
            </div>

            {!isCollapsed && (
              <div className="flex items-center gap-1.5 shrink-0">
                {badge ? (
                  renderBadge(badge, badgeVariant)
                ) : (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-[#94A3B8]">
                    <LtrNumber variant="mono">{items.length}</LtrNumber>
                  </span>
                )}
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#94A3B8] transition-transform duration-200 ease-out ${
                    isOpen ? 'rotate-0 text-[#F8FAFC]' : isRtl ? 'rotate-90' : '-rotate-90'
                  }`}
                />
              </div>
            )}
          </button>

          {/* Collapsed Mode Obsidian Flyout Popover */}
          {isCollapsed && (
            <div className="pointer-events-none group-hover:pointer-events-auto group-focus-within:pointer-events-auto opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 scale-95 group-hover:scale-100 transition-all duration-150 absolute top-0 inset-s-full ms-2.5 z-50 min-w-[220px] before:content-[''] before:absolute before:inset-y-0 before:-inset-s-3 before:w-3">
              <div className="glass-bezel-sky rounded-[18px]">
                <div className="glass-obsidian rounded-[16.5px] p-2 space-y-1">
                  <div className="flex items-center justify-between px-2 py-1.5 border-b border-[rgba(255,255,255,0.08)] mb-1">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-[#38BDF8]" />
                      <span className="font-bold text-[#F8FAFC] text-xs">{groupLabel}</span>
                    </div>
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-[rgba(255,255,255,0.06)] text-[#94A3B8]">
                      <LtrNumber variant="mono">{items.length}</LtrNumber>
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5 max-h-[70dvh] overflow-y-auto hide-scrollbar">
                    {items.map((subItem) => {
                      const subLabel = t(subItem.labelKey);
                      const isCurrent = isChildActive(subItem.to);
                      return (
                        <NavLink
                          key={subItem.to}
                          to={subItem.to}
                          onClick={onItemClick}
                          className={`flex min-h-[36px] items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-[#106BA3]/22 text-[#7DD3FC] font-bold border border-[#38BDF8]/35'
                              : 'text-[#CBD5E1] hover:bg-[rgba(255,255,255,0.06)] hover:text-[#F8FAFC] border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <subItem.icon
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isCurrent ? 'text-[#38BDF8]' : 'opacity-75'
                              }`}
                            />
                            <span className="truncate">{subLabel}</span>
                          </div>
                          {renderBadge(subItem.badge, subItem.badgeVariant)}
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Expanded Mode: Inset Obsidian Card & Luminous Vertical Rail */}
        {!isCollapsed && isOpen && (
          <div
            id={contentId}
            className="relative glass-obsidian-recessed rounded-2xl p-1.5 space-y-0.5 transition-all duration-200"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3 bottom-3 inset-s-3 w-[1.5px] rounded-full bg-[rgba(255,255,255,0.08)]"
            />

            {items.map((subItem) => {
              const subLabel = t(subItem.labelKey);
              const active = isChildActive(subItem.to);
              return (
                <NavLink
                  key={subItem.to}
                  to={subItem.to}
                  onClick={onItemClick}
                  className={`group/item relative flex min-h-[36px] items-center justify-between rounded-xl py-1.5 ps-6 pe-2.5 text-xs font-medium transition-all cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] ${
                    active
                      ? 'bg-[#106BA3]/22 text-[#F8FAFC] font-bold border border-[#38BDF8]/35'
                      : 'text-[#CBD5E1] hover:bg-[rgba(255,255,255,0.05)] hover:text-[#F8FAFC] border border-transparent'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-s-[10px] top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full transition-all ${
                      active
                        ? 'bg-[#38BDF8] scale-125 shadow-[0_0_8px_#38BDF8]'
                        : 'bg-[rgba(255,255,255,0.22)] group-hover/item:bg-[#7DD3FC]'
                    }`}
                  />
                  <div className="flex items-center gap-2 min-w-0">
                    <subItem.icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active
                          ? 'text-[#38BDF8]'
                          : 'text-[#94A3B8] group-hover/item:text-[#F8FAFC]'
                      }`}
                    />
                    <span className="truncate">{subLabel}</span>
                  </div>

                  {renderBadge(subItem.badge, subItem.badgeVariant)}
                </NavLink>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);

SidebarNavCollapsible.displayName = 'SidebarNavCollapsible';
