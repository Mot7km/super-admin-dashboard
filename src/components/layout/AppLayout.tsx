import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  CreditCard,
  Store,
  Tags,
  Sparkles,
  TrendingUp,
  Headphones,
  ShieldCheck,
  Sun,
  Moon,
  Globe,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { useTheme } from '../../../app/context/ThemeContext';
import { superAdminApi } from '../../api/superAdminApi';
import { DropdownMenu } from '../ui/DropdownMenu';

interface NavEntry {
  to: string;
  labelEn: string;
  labelAr: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: 'warning' | 'danger' | 'neutral';
  tier: 'P0' | 'P1' | 'P2';
}

const AppLayout = () => {
  const { locale, isRtl, toggleLocale } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const isAr = locale === 'ar';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [badges, setBadges] = useState({
    pendingPayments: 0,
    expiringTrials: 0,
    failedAi: 0,
    openTickets: 0,
    isDemo: true,
  });

  useEffect(() => {
    let active = true;
    const loadBadges = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const [overview, aiJobs, tickets] = await Promise.all([
        superAdminApi.getOverview(),
        superAdminApi.getAiImports('failed'),
        superAdminApi.getSupportTickets(),
      ]);
      if (!active) return;
      setBadges({
        pendingPayments: overview.pendingPaymentsCount,
        expiringTrials: overview.trialsExpiringIn48h,
        failedAi: aiJobs.length,
        openTickets: tickets.filter((t) => t.status === 'open').length,
        isDemo: superAdminApi.isDemoMode(),
      });
    };
    void loadBadges();
    const timer = setInterval(loadBadges, 30_000);
    const onVisibilityChange = () => {
      if (!document.hidden) void loadBadges();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const navItems: NavEntry[] = [
    {
      to: '/',
      labelEn: 'Overview',
      labelAr: 'نظرة عامة',
      icon: LayoutDashboard,
      tier: 'P0',
    },
    {
      to: '/payments',
      labelEn: 'InstaPay Queue',
      labelAr: 'مراجعة التحويلات',
      icon: CreditCard,
      badge: badges.pendingPayments,
      badgeTone: 'danger',
      tier: 'P0',
    },
    {
      to: '/tenants',
      labelEn: 'Tenants',
      labelAr: 'المطاعم والمشتركين',
      icon: Store,
      badge: badges.expiringTrials,
      badgeTone: 'warning',
      tier: 'P0',
    },
    {
      to: '/plans',
      labelEn: 'Plans & Promos',
      labelAr: 'الباقات والعروض',
      icon: Tags,
      tier: 'P0',
    },
    {
      to: '/ai-imports',
      labelEn: 'AI Importer',
      labelAr: 'مراقب الـ AI',
      icon: Sparkles,
      badge: badges.failedAi,
      badgeTone: 'danger',
      tier: 'P1',
    },
    {
      to: '/growth',
      labelEn: 'Growth & Referrals',
      labelAr: 'النمو والإحالات',
      icon: TrendingUp,
      tier: 'P1',
    },
    {
      to: '/support',
      labelEn: 'Support & Broadcast',
      labelAr: 'الدعم والإعلانات',
      icon: Headphones,
      badge: badges.openTickets,
      badgeTone: 'warning',
      tier: 'P1',
    },
    {
      to: '/security',
      labelEn: 'Audit & Team',
      labelAr: 'سجل التدقيق والفريق',
      icon: ShieldCheck,
      tier: 'P2',
    },
  ];

  const renderBadge = (count?: number, tone: NavEntry['badgeTone'] = 'neutral') => {
    if (!count || count <= 0) return null;
    const cls =
      tone === 'danger'
        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
        : tone === 'warning'
          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
          : 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30';
    return (
      <span className={`px-1.5 py-0.5 text-[11px] font-mono font-bold rounded-md border ${cls}`}>
        {count}
      </span>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--surface)] border-e border-[var(--color-border)]">
      <div className="p-3 space-y-4">
        {/* Mot7km Brand Header */}
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-2 py-2`}>
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--card)] border border-[var(--color-border)] p-1 shadow-[var(--card-shadow)]">
                <img
                  src="/assets/logo/Mot7km_Logo.png"
                  alt="Mot7km"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-sm font-extrabold bg-brand-gradient text-gradient leading-tight">
                  Mot7km
                </p>
                <p className="text-[11px] font-medium text-[var(--text-muted)] leading-tight">
                  {isAr ? 'لوحة السوبر أدمن' : 'Super Admin'}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label={isAr ? 'طي القائمة' : 'Toggle sidebar'}
          >
            {collapsed ? (
              isRtl ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />
            ) : (
              isRtl ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Super Admin Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? (isAr ? item.labelAr : item.labelEn) : undefined}
                className={({ isActive }) =>
                  `relative flex items-center ${
                    collapsed ? 'justify-center px-0' : 'justify-between px-3'
                  } py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[var(--primary)]/15 via-[var(--primary)]/8 to-transparent text-[var(--primary)] font-bold border border-[var(--primary)]/25 shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--elevated)]/70 hover:text-[var(--text-primary)] border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className={`absolute inset-y-1.5 w-1 rounded-e-full bg-brand-gradient ${
                          isRtl ? 'right-0 rounded-s-full rounded-e-none' : 'left-0'
                        }`}
                      />
                    )}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
                      )}
                    </div>
                    {!collapsed && renderBadge(item.badge, item.badgeTone)}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User & Logout Footer */}
      <div className="border-t border-border p-3 space-y-2">
        {!collapsed && user && (
          <div className="px-2 py-1.5 rounded-xl bg-surface-subtle/60 border border-border/60">
            <p className="text-xs font-bold text-foreground truncate">{user.name}</p>
            <p className="text-[11px] text-muted-foreground truncate">{user.role}</p>
          </div>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          className={`flex w-full items-center ${
            collapsed ? 'justify-center' : 'gap-2.5 px-3'
          } py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-dvh">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--color-border)] bg-[var(--surface)]/90 backdrop-blur-md px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden h-9 w-9 rounded-lg border border-[var(--color-border)] bg-[var(--card)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--elevated)] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand-gradient" />
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {isAr ? 'مركز قيادة Mot7km · مصر (EGP)' : 'Mot7km Command Center · Egypt (EGP)'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                badges.isDemo
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
              }`}
            >
              {badges.isDemo
                ? isAr
                  ? 'وضع معاينة محلي'
                  : 'Demo Mode'
                : isAr
                  ? 'متصل بالخادم'
                  : 'Live API'}
            </span>

            <button
              type="button"
              onClick={toggleLocale}
              className="h-9 px-2.5 rounded-lg border border-border bg-surface-subtle/50 hover:bg-surface-subtle text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title={isAr ? 'Switch to English' : 'التبديل للعربية'}
            >
              <Globe className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{isAr ? 'EN' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="h-9 w-9 rounded-lg border border-border bg-surface-subtle/50 hover:bg-surface-subtle flex items-center justify-center cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>

            {user && (
              <DropdownMenu
                trigger={
                  <button
                    type="button"
                    className="h-9 px-2.5 rounded-lg border border-border bg-surface-subtle/50 hover:bg-surface-subtle text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="h-5 w-5 rounded-md bg-primary/15 text-primary font-bold flex items-center justify-center text-[11px]">
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline max-w-28 truncate">{user.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                }
                header={
                  <div>
                    <p className="text-xs font-bold text-foreground truncate">{user.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {user.role} · {user.email}
                    </p>
                  </div>
                }
                items={[
                  {
                    id: 'logout',
                    label: isAr ? 'تسجيل الخروج' : 'Sign Out',
                    icon: <LogOut className="h-3.5 w-3.5" />,
                    danger: true,
                    onClick: () => void logout(),
                  },
                ]}
              />
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
