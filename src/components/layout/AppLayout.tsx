import { useEffect, useState, type ComponentType } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CreditCard,
  Store,
  Tags,
  Sparkles,
  TrendingUp,
  Headphones,
  ShieldCheck,
  Globe,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  FileText,
  Users,
  LayoutTemplate,
  Rocket,
  HelpCircle,
  SearchCode,
  Scale,
  Trash2,
  Layers,
  Receipt,
  Share2,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchSidebarBadges } from '../../store/slices/superAdminSlice';
import { DropdownMenu } from '../ui/DropdownMenu';
import { Mot7kmBackground } from '../ui/Mot7kmBackground';
import { ScrollHorizonDivider } from '../ui/ScrollHorizonDivider';
import { ResponsiveContainer } from '../responsive/ResponsiveContainer';
import { LtrNumber } from '../ui/LtrNumber';

interface SubNavEntry {
  to: string;
  tabParam: string;
  isDefault?: boolean;
  labelEn: string;
  labelAr: string;
}

interface NavEntry {
  to: string;
  labelEn: string;
  labelAr: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: 'warning' | 'danger' | 'neutral';
  children?: SubNavEntry[];
}

interface NavCategory {
  id: string;
  titleEn: string;
  titleAr: string;
  icon: ComponentType<{ className?: string }>;
  items: NavEntry[];
}

const GROUPS_STORAGE_KEY = 'mot7km_superadmin_sidebar_groups_v1';
const THREADS_STORAGE_KEY = 'mot7km_superadmin_sidebar_threads_v1';

function readStoredMap(storageKey: string): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, boolean>;
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

function writeStoredMap(storageKey: string, map: Record<string, boolean>) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    // Ignore storage write errors
  }
}

const AppLayout = () => {
  const { locale, isRtl, toggleLocale } = useTranslation();
  const { user, logout } = useAuth();
  const location = useLocation();
  const isAr = locale === 'ar';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() =>
    readStoredMap(GROUPS_STORAGE_KEY)
  );
  const [collapsedThreads, setCollapsedThreads] = useState<Record<string, boolean>>(() =>
    readStoredMap(THREADS_STORAGE_KEY)
  );
  const dispatch = useAppDispatch();
  const badges = useAppSelector((state) => state.ui.badges);
  const isDemo = useAppSelector((state) => state.ui.isDemoMode);

  const toggleCategory = (categoryId: string) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [categoryId]: !prev[categoryId] };
      writeStoredMap(GROUPS_STORAGE_KEY, next);
      return next;
    });
  };

  const toggleThread = (itemTo: string) => {
    setCollapsedThreads((prev) => {
      const next = { ...prev, [itemTo]: !prev[itemTo] };
      writeStoredMap(THREADS_STORAGE_KEY, next);
      return next;
    });
  };

  useEffect(() => {
    const loadBadges = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void dispatch(fetchSidebarBadges());
    };
    loadBadges();
    const timer = setInterval(loadBadges, 30_000);
    const onVisibilityChange = () => {
      if (!document.hidden) loadBadges();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [dispatch]);

  const navCategories: NavCategory[] = [
    {
      id: 'core_ops',
      titleEn: 'Core Operations',
      titleAr: 'العمليات الرئيسية',
      icon: Layers,
      items: [
        {
          to: '/',
          labelEn: 'Overview',
          labelAr: 'نظرة عامة',
          icon: LayoutDashboard,
        },
        {
          to: '/tenants',
          labelEn: 'Tenants',
          labelAr: 'المطاعم والمشتركين',
          icon: Store,
          badge: badges.expiringTrials,
          badgeTone: 'warning',
        },
        {
          to: '/ai-imports',
          labelEn: 'AI Importer',
          labelAr: 'مراقب الـ AI',
          icon: Sparkles,
          badge: badges.failedAi,
          badgeTone: 'danger',
        },
        {
          to: '/support',
          labelEn: 'Support & Broadcast',
          labelAr: 'الدعم والإعلانات',
          icon: Headphones,
          badge: badges.openTickets,
          badgeTone: 'warning',
        },
      ],
    },
    {
      id: 'billing_finance',
      titleEn: 'Billing & Finance',
      titleAr: 'المالية والاشتراكات',
      icon: Wallet,
      items: [
        {
          to: '/payments',
          labelEn: 'InstaPay Queue',
          labelAr: 'مراجعة التحويلات',
          icon: CreditCard,
          badge: badges.pendingPayments,
          badgeTone: 'danger',
        },
        {
          to: '/expenses',
          labelEn: 'Costs & Revenue',
          labelAr: 'التكاليف والإيرادات',
          icon: Receipt,
          children: [
            {
              to: '/expenses?tab=costs',
              tabParam: 'costs',
              isDefault: true,
              labelEn: 'Costs & Expenses',
              labelAr: 'التكاليف والمصاريف',
            },
            {
              to: '/expenses?tab=revenue',
              tabParam: 'revenue',
              labelEn: 'Revenue & MRR',
              labelAr: 'الإيرادات والباقات',
            },
            {
              to: '/expenses?tab=analysis',
              tabParam: 'analysis',
              labelEn: 'Profit & ROI Analysis',
              labelAr: 'تحليل الربحية والـ ROI',
            },
          ],
        },
        {
          to: '/plans',
          labelEn: 'Plans & Founding 30',
          labelAr: 'الباقات وFounding 30',
          icon: Tags,
          children: [
            {
              to: '/plans?tab=plans',
              tabParam: 'plans',
              isDefault: true,
              labelEn: 'Plans & Copy',
              labelAr: 'الباقات والأسعار',
            },
            {
              to: '/plans?tab=founding',
              tabParam: 'founding',
              labelEn: 'Founding 30 & Promos',
              labelAr: 'حملة Founding 30 والأكواد',
            },
            {
              to: '/plans?tab=matrix',
              tabParam: 'matrix',
              labelEn: 'Comparison Matrix',
              labelAr: 'مصفوفة المقارنة',
            },
          ],
        },
      ],
    },
    {
      id: 'growth_crm',
      titleEn: 'Growth & CRM',
      titleAr: 'النمو والعملاء',
      icon: TrendingUp,
      items: [
        {
          to: '/website/leads',
          labelEn: 'Leads & Waitlist',
          labelAr: 'العملاء والـ Waitlist',
          icon: Users,
          badge: badges.newLeads,
          badgeTone: 'warning',
          children: [
            {
              to: '/website/leads?tab=leads',
              tabParam: 'leads',
              isDefault: true,
              labelEn: 'Leads Pipeline',
              labelAr: 'خط أنابيب المبيعات',
            },
            {
              to: '/website/leads?tab=waitlist',
              tabParam: 'waitlist',
              labelEn: 'Roadmap Waitlist',
              labelAr: 'قائمة انتظار الميزات',
            },
          ],
        },
        {
          to: '/growth',
          labelEn: 'Referrals & Funnel',
          labelAr: 'الإحالات وقمع النمو',
          icon: TrendingUp,
          children: [
            {
              to: '/growth?tab=viral',
              tabParam: 'viral',
              isDefault: true,
              labelEn: 'Viral Tenant Referrals',
              labelAr: 'إحالات المطاعم (K-Factor)',
            },
            {
              to: '/growth?tab=partners',
              tabParam: 'partners',
              labelEn: 'Partner ?ref= Attribution',
              labelAr: 'شركاء التسويق وتتبع ?ref=',
            },
          ],
        },
        {
          to: '/social',
          labelEn: 'Social Media',
          labelAr: 'السوشيال ميديا',
          icon: Share2,
          children: [
            {
              to: '/social?tab=composer',
              tabParam: 'composer',
              isDefault: true,
              labelEn: 'Compose & Preview',
              labelAr: 'إنشاء ومعاينة',
            },
            {
              to: '/social?tab=calendar',
              tabParam: 'calendar',
              labelEn: 'Scheduled & Published',
              labelAr: 'المجدول والمنشور',
            },
            {
              to: '/social?tab=accounts',
              tabParam: 'accounts',
              labelEn: 'Connected Channels',
              labelAr: 'الحسابات المتصلة',
            },
          ],
        },
      ],
    },
    {
      id: 'website_cms',
      titleEn: 'Website CMS',
      titleAr: 'إدارة الموقع',
      icon: Globe,
      items: [
        {
          to: '/website/settings',
          labelEn: 'Brand & Settings',
          labelAr: 'الإعدادات والهوية',
          icon: Globe,
        },
        {
          to: '/website/templates',
          labelEn: 'Menu Templates',
          labelAr: 'قوالب المنيو',
          icon: LayoutTemplate,
          children: [
            {
              to: '/website/templates?tab=templates',
              tabParam: 'templates',
              isDefault: true,
              labelEn: 'Demo Templates',
              labelAr: 'القوالب الحيّة',
            },
            {
              to: '/website/templates?tab=simulator',
              tabParam: 'simulator',
              labelEn: 'Brand Simulator',
              labelAr: 'إعدادات المحاكي',
            },
          ],
        },
        {
          to: '/website/features',
          labelEn: 'Features & Roadmap',
          labelAr: 'المميزات وخارطة OS',
          icon: Rocket,
          children: [
            {
              to: '/website/features?tab=roadmap',
              tabParam: 'roadmap',
              isDefault: true,
              labelEn: 'OS Roadmap (2×2)',
              labelAr: 'خارطة طريق OS',
            },
            {
              to: '/website/features?tab=features',
              tabParam: 'features',
              labelEn: 'Live Features Deck',
              labelAr: 'المميزات الحيّة',
            },
          ],
        },
        {
          to: '/website/blog',
          labelEn: 'Blog & Sitemap',
          labelAr: 'المدونة والـ SEO',
          icon: FileText,
        },
        {
          to: '/website/content',
          labelEn: 'FAQ, About & Team',
          labelAr: 'الأسئلة وعن متحكم',
          icon: HelpCircle,
          children: [
            {
              to: '/website/content?tab=faq',
              tabParam: 'faq',
              isDefault: true,
              labelEn: 'FAQ Items',
              labelAr: 'الأسئلة الشائعة',
            },
            {
              to: '/website/content?tab=about',
              tabParam: 'about',
              labelEn: 'Timeline & Pillars',
              labelAr: 'المخطط الزمني والركائز',
            },
            {
              to: '/website/content?tab=team',
              tabParam: 'team',
              labelEn: 'Founding Team',
              labelAr: 'الفريق المؤسس',
            },
          ],
        },
        {
          to: '/website/seo-media',
          labelEn: 'SEO, 301s & Media',
          labelAr: 'السيو والوسائط 301',
          icon: SearchCode,
          children: [
            {
              to: '/website/seo-media?tab=seo',
              tabParam: 'seo',
              isDefault: true,
              labelEn: 'SEO Overrides',
              labelAr: 'تجاوزات SEO',
            },
            {
              to: '/website/seo-media?tab=redirects',
              tabParam: 'redirects',
              labelEn: 'URL Redirects (301/302)',
              labelAr: 'التحويلات 301/302',
            },
            {
              to: '/website/seo-media?tab=media',
              tabParam: 'media',
              labelEn: 'Media Library',
              labelAr: 'مكتبة الوسائط',
            },
          ],
        },
      ],
    },
    {
      id: 'compliance',
      titleEn: 'Logs & Compliance',
      titleAr: 'السجلات والامتثال',
      icon: ShieldCheck,
      items: [
        {
          to: '/security',
          labelEn: 'Logs & Security',
          labelAr: 'السجلات والأمان',
          icon: ShieldCheck,
          children: [
            {
              to: '/security?tab=general_logs',
              tabParam: 'general_logs',
              isDefault: true,
              labelEn: 'General Logs',
              labelAr: 'السجلات العامة',
            },
            {
              to: '/security?tab=audit_logs',
              tabParam: 'audit_logs',
              labelEn: 'Admin Audit Logs',
              labelAr: 'سجل تدقيق المشرفين',
            },
            {
              to: '/security?tab=team_health',
              tabParam: 'team_health',
              labelEn: 'Team & System Health',
              labelAr: 'الفريق وصحة النظام',
            },
          ],
        },
        {
          to: '/compliance/deletions',
          labelEn: 'Deletion Queue (7d)',
          labelAr: 'حذف الحسابات (7 أيام)',
          icon: Trash2,
          badge: badges.pendingDeletions,
          badgeTone: 'warning',
        },
        {
          to: '/website/legal',
          labelEn: 'Legal & Versions',
          labelAr: 'السياسات القانونية',
          icon: Scale,
        },
      ],
    },
  ];

  const isRouteActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  const isSubItemActive = (parentTo: string, sub: SubNavEntry) => {
    if (!isRouteActive(parentTo)) return false;
    const currentTab = new URLSearchParams(location.search).get('tab');
    return currentTab ? currentTab === sub.tabParam : Boolean(sub.isDefault);
  };

  const allCollapsed = navCategories.every((c) => Boolean(collapsedGroups[c.id]));

  const handleToggleAllCategories = () => {
    const nextState: Record<string, boolean> = {};
    navCategories.forEach((c) => {
      nextState[c.id] = !allCollapsed;
    });
    setCollapsedGroups(nextState);
    writeStoredMap(GROUPS_STORAGE_KEY, nextState);
  };

  const renderBadge = (count?: number, tone: NavEntry['badgeTone'] = 'neutral') => {
    if (!count || count <= 0) return null;
    const cls =
      tone === 'danger'
        ? 'bg-[#F43F5E]/15 text-[#FDA4AF] border-[#F43F5E]/35'
        : tone === 'warning'
          ? 'bg-[#F3D98B]/14 text-[#F3D98B] border-[#D4AF37]/35'
          : 'bg-[rgba(255,255,255,0.06)] text-[#CBD5E1] border-[rgba(255,255,255,0.12)]';
    return (
      <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md border shrink-0 ${cls}`}>
        <LtrNumber variant="mono">{count}</LtrNumber>
      </span>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#060B18]/96 backdrop-blur-2xl border-e border-[rgba(255,255,255,0.08)]">
      {/* Brand Header */}
      <div className="shrink-0">
        <div
          className={`flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-3.5'} h-15`}
        >
          {!collapsed && (
            <NavLink
              to="/"
              onClick={() => setMobileOpen(false)}
              className="group flex items-center gap-2.5 min-w-0"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0A1124] border border-[rgba(255,255,255,0.14)] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-transform duration-300 group-hover:rotate-12">
                <img
                  src="/assets/logo/Mot7km_Logo.png"
                  alt="Mot7km"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#F8FAFC] leading-tight flex items-center gap-1.5">
                  <span>Mot7km</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
                </p>
                <p className="text-[11px] font-medium text-[#94A3B8] leading-tight truncate">
                  {isAr ? 'لوحة السوبر أدمن' : 'Super Admin OS'}
                </p>
              </div>
            </NavLink>
          )}

          <div className="flex items-center gap-1">
            {!collapsed && (
              <button
                type="button"
                onClick={handleToggleAllCategories}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[rgba(255,255,255,0.07)] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                title={
                  allCollapsed
                    ? isAr
                      ? 'فتح كل الفئات'
                      : 'Expand all groups'
                    : isAr
                      ? 'طي كل الفئات'
                      : 'Collapse all groups'
                }
                aria-label={allCollapsed ? 'Expand all categories' : 'Collapse all categories'}
              >
                {allCollapsed ? (
                  <ChevronsUpDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronsDownUp className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[rgba(255,255,255,0.07)] hover:text-[#F8FAFC] transition-colors cursor-pointer"
              aria-label={isAr ? 'طي القائمة الجانبية' : 'Toggle sidebar'}
            >
              {collapsed ? (
                isRtl ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" />
                )
              ) : isRtl ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[rgba(255,255,255,0.07)] hover:text-[#F8FAFC] cursor-pointer"
              aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <ScrollHorizonDivider variant="sky" />
      </div>

      {/* Categorized Collapsible Navigation */}
      <div
        className={`flex-1 p-3 space-y-2.5 ${
          collapsed ? 'overflow-visible' : 'overflow-y-auto hide-scrollbar'
        }`}
      >
        {collapsed && (
          <div className="flex justify-center pb-2 mb-1 border-b border-[rgba(255,255,255,0.08)]">
            <NavLink
              to="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0A1124] border border-[rgba(255,255,255,0.14)] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
              title="Mot7km Super Admin"
            >
              <img
                src="/assets/logo/Mot7km_Logo.png"
                alt="Mot7km"
                className="h-full w-full object-contain"
              />
            </NavLink>
          </div>
        )}

        <nav className="space-y-2" aria-label="Super Admin Navigation">
          {navCategories.map((category) => {
            const CategoryIcon = category.icon;
            const isOpen = !collapsedGroups[category.id];
            const hasActiveChild = category.items.some((entry) => isRouteActive(entry.to));
            const categoryBadgeTotal = category.items.reduce(
              (sum, entry) => sum + (entry.badge ?? 0),
              0
            );
            const hasDanger = category.items.some(
              (entry) => (entry.badge ?? 0) > 0 && entry.badgeTone === 'danger'
            );

            // Collapsed Desktop Mode: Category Icon with Obsidian Flyout Popover
            if (collapsed) {
              return (
                <div key={category.id} className="relative group/cat flex justify-center">
                  <button
                    type="button"
                    aria-label={isAr ? category.titleAr : category.titleEn}
                    className={`relative flex h-11 w-11 items-center justify-center rounded-xl border transition-all cursor-pointer ${
                      hasActiveChild
                        ? 'bg-[#106BA3]/22 border-[#38BDF8]/45 text-[#7DD3FC] shadow-[0_0_16px_rgba(56,189,248,0.22)]'
                        : 'bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.08)] text-[#94A3B8] hover:bg-[rgba(255,255,255,0.08)] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {hasActiveChild && (
                      <span className="absolute inset-y-2 w-1 rounded-e-full bg-brand-gradient inset-s-0 shadow-[0_0_8px_rgba(56,189,248,0.75)]" />
                    )}
                    <CategoryIcon className="h-4 w-4" />
                    {categoryBadgeTotal > 0 && (
                      <span
                        className={`absolute -top-1 -inset-e-1 h-2.5 w-2.5 rounded-full ring-2 ring-[#060B18] ${
                          hasDanger ? 'bg-[#F43F5E]' : 'bg-[#F3D98B]'
                        }`}
                      />
                    )}
                  </button>

                  {/* Hover Flyout Popover */}
                  <div className="pointer-events-none group-hover/cat:pointer-events-auto group-focus-within/cat:pointer-events-auto opacity-0 group-hover/cat:opacity-100 group-focus-within/cat:opacity-100 scale-95 group-hover/cat:scale-100 group-focus-within/cat:scale-100 transition-all duration-150 absolute top-0 inset-s-full ms-2.5 z-50 min-w-[232px] before:content-[''] before:absolute before:inset-y-0 before:-inset-s-3 before:w-3">
                    <div className="glass-bezel-sky rounded-[18px]">
                      <div className="glass-obsidian rounded-[16.5px] p-2 space-y-1">
                        <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-[rgba(255,255,255,0.08)] mb-1">
                          <div className="flex items-center gap-2">
                            <CategoryIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
                            <span className="text-xs font-bold text-[#F8FAFC]">
                              {isAr ? category.titleAr : category.titleEn}
                            </span>
                          </div>
                          {categoryBadgeTotal > 0 ? (
                            renderBadge(categoryBadgeTotal, hasDanger ? 'danger' : 'warning')
                          ) : (
                            <span className="px-1.5 py-0.5 text-[10px] rounded bg-[rgba(255,255,255,0.06)] text-[#94A3B8]">
                              <LtrNumber variant="mono">{category.items.length}</LtrNumber>
                            </span>
                          )}
                        </div>
                        <div className="space-y-0.5">
                          {category.items.map((item) => {
                            const Icon = item.icon;
                            return (
                              <div key={item.to} className="space-y-0.5">
                                <NavLink
                                  to={item.to}
                                  end={item.to === '/'}
                                  className={({ isActive }) =>
                                    `flex min-h-[36px] items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
                                      isActive
                                        ? 'bg-[#106BA3]/22 border border-[#38BDF8]/40 text-[#7DD3FC] font-bold'
                                        : 'text-[#CBD5E1] hover:bg-[rgba(255,255,255,0.06)] hover:text-[#F8FAFC] border border-transparent'
                                    }`
                                  }
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Icon className="h-3.5 w-3.5 shrink-0" />
                                    <span className="truncate">
                                      {isAr ? item.labelAr : item.labelEn}
                                    </span>
                                  </div>
                                  {renderBadge(item.badge, item.badgeTone)}
                                </NavLink>

                                {item.children && item.children.length > 0 && (
                                  <div className="relative ms-4 ps-2.5 space-y-0.5 before:content-[''] before:absolute before:top-0 before:bottom-2 before:inset-s-0 before:w-px before:bg-[rgba(255,255,255,0.12)]">
                                    {item.children.map((sub) => {
                                      const subActive = isSubItemActive(item.to, sub);
                                      return (
                                        <NavLink
                                          key={sub.to}
                                          to={sub.to}
                                          className={`relative flex min-h-[28px] items-center gap-2 rounded-lg px-2 py-1 text-[11px] transition-colors before:content-[''] before:absolute before:top-1/2 before:-translate-y-1/2 before:-inset-s-2.5 before:w-2 before:h-px before:bg-[rgba(255,255,255,0.12)] ${
                                            subActive
                                              ? 'bg-[#38BDF8]/12 text-[#7DD3FC] font-bold'
                                              : 'text-[#94A3B8] hover:bg-[rgba(255,255,255,0.05)] hover:text-[#F8FAFC]'
                                          }`}
                                        >
                                          <span
                                            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                              subActive ? 'bg-[#38BDF8]' : 'bg-[#475569]'
                                            }`}
                                          />
                                          <span className="truncate">
                                            {isAr ? sub.labelAr : sub.labelEn}
                                          </span>
                                        </NavLink>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            // Expanded Mode: Collapsible Category Accordion with Inset Obsidian Rail
            return (
              <div key={category.id} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => toggleCategory(category.id)}
                  aria-expanded={isOpen}
                  aria-controls={`sidebar-group-${category.id}`}
                  className={`flex min-h-[32px] w-full items-center justify-between px-2.5 py-1 rounded-lg text-[11px] font-bold eyebrow-latin transition-colors cursor-pointer ${
                    hasActiveChild
                      ? 'text-[#CBD5E1]'
                      : 'text-[#64748B] hover:text-[#CBD5E1]'
                  }`}
                >
                  <span className="truncate">{isAr ? category.titleAr : category.titleEn}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isOpen && categoryBadgeTotal > 0 && (
                      renderBadge(categoryBadgeTotal, hasDanger ? 'danger' : 'warning')
                    )}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        isOpen ? 'rotate-0 text-[#CBD5E1]' : isRtl ? 'rotate-90' : '-rotate-90'
                      }`}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div
                    id={`sidebar-group-${category.id}`}
                    className="space-y-0.5"
                  >
                    {category.items.map((item) => {
                      const Icon = item.icon;
                      const hasChildren = Boolean(item.children && item.children.length > 0);
                      const isThreadOpen = !collapsedThreads[item.to];
                      const parentActive = isRouteActive(item.to);

                      return (
                        <div key={item.to} className="space-y-0.5">
                          {hasChildren ? (
                            <button
                              type="button"
                              onClick={() => toggleThread(item.to)}
                              aria-expanded={isThreadOpen}
                              className={`group/nav relative flex min-h-[38px] w-full items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                parentActive
                                  ? 'bg-[rgba(56,189,248,0.10)] text-[#F8FAFC] font-bold'
                                  : 'text-[#94A3B8] hover:bg-[rgba(255,255,255,0.05)] hover:text-[#F8FAFC]'
                              }`}
                            >
                              {parentActive && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-y-2 inset-s-0 w-[3px] rounded-e-full bg-[#38BDF8]"
                                />
                              )}
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Icon
                                  className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                                    parentActive
                                      ? 'text-[#38BDF8]'
                                      : 'text-[#94A3B8] group-hover/nav:text-[#F8FAFC]'
                                  }`}
                                />
                                <span className="truncate">
                                  {isAr ? item.labelAr : item.labelEn}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {renderBadge(item.badge, item.badgeTone)}
                                <ChevronDown
                                  className={`h-3.5 w-3.5 text-[#64748B] transition-transform duration-200 ${
                                    isThreadOpen ? 'rotate-0 text-[#94A3B8]' : isRtl ? 'rotate-90' : '-rotate-90'
                                  }`}
                                />
                              </div>
                            </button>
                          ) : (
                            <NavLink
                              to={item.to}
                              end={item.to === '/'}
                              onClick={() => setMobileOpen(false)}
                              className={({ isActive }) =>
                                `group/nav relative flex min-h-[38px] items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                  isActive
                                    ? 'bg-[rgba(56,189,248,0.10)] text-[#F8FAFC] font-bold'
                                    : 'text-[#94A3B8] hover:bg-[rgba(255,255,255,0.05)] hover:text-[#F8FAFC]'
                                }`
                              }
                            >
                              {({ isActive }) => (
                                <>
                                  {isActive && (
                                    <span
                                      aria-hidden="true"
                                      className="absolute inset-y-2 inset-s-0 w-[3px] rounded-e-full bg-[#38BDF8]"
                                    />
                                  )}
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <Icon
                                      className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                                        isActive
                                          ? 'text-[#38BDF8]'
                                          : 'text-[#94A3B8] group-hover/nav:text-[#F8FAFC]'
                                      }`}
                                    />
                                    <span className="truncate">
                                      {isAr ? item.labelAr : item.labelEn}
                                    </span>
                                  </div>
                                  {renderBadge(item.badge, item.badgeTone)}
                                </>
                              )}
                            </NavLink>
                          )}

                          {hasChildren && isThreadOpen && item.children && (
                            <div className="relative ms-4 ps-3 mt-0.5 mb-1.5 space-y-0.5 before:content-[''] before:absolute before:top-0 before:bottom-2.5 before:inset-s-0 before:w-px before:bg-[rgba(255,255,255,0.12)]">
                              {item.children.map((sub) => {
                                const subActive = isSubItemActive(item.to, sub);
                                return (
                                  <NavLink
                                    key={sub.to}
                                    to={sub.to}
                                    onClick={() => setMobileOpen(false)}
                                    className={`group/sub relative flex min-h-[30px] items-center gap-2 px-2.5 py-1 rounded-lg text-[11px] transition-colors before:content-[''] before:absolute before:top-1/2 before:-translate-y-1/2 before:-inset-s-3 before:w-2.5 before:h-px before:bg-[rgba(255,255,255,0.12)] ${
                                      subActive
                                        ? 'bg-[rgba(56,189,248,0.12)] text-[#7DD3FC] font-bold'
                                        : 'text-[#94A3B8] hover:bg-[rgba(255,255,255,0.04)] hover:text-[#F8FAFC] font-medium'
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full shrink-0 transition-colors ${
                                        subActive
                                          ? 'bg-[#38BDF8] shadow-[0_0_6px_rgba(56,189,248,0.8)]'
                                          : 'bg-[#475569] group-hover/sub:bg-[#94A3B8]'
                                      }`}
                                    />
                                    <span className="truncate">
                                      {isAr ? sub.labelAr : sub.labelEn}
                                    </span>
                                  </NavLink>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* User & Sign Out Footer */}
      <div className="shrink-0 border-t border-[rgba(255,255,255,0.08)] p-3 space-y-2 pb-safe">
        {!collapsed && user && (
          <div className="px-3 py-2.5 rounded-xl glass-obsidian-recessed flex items-center gap-2.5">
            <span className="h-8 w-8 shrink-0 rounded-lg bg-[#188AC2]/20 border border-[#38BDF8]/35 text-[#7DD3FC] font-extrabold flex items-center justify-center text-xs">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#F8FAFC] truncate">{user.name}</p>
              <p className="text-[11px] text-[#94A3B8] truncate">{user.role}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          title={collapsed ? (isAr ? 'تسجيل الخروج' : 'Sign Out') : undefined}
          className={`flex min-h-[42px] w-full items-center ${
            collapsed ? 'justify-center' : 'gap-2.5 px-3'
          } py-2 rounded-xl text-xs font-semibold text-[#FDA4AF] hover:bg-[#F43F5E]/14 border border-transparent hover:border-[#F43F5E]/30 transition-all cursor-pointer`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-[100dvh] bg-[#050914] text-[#F8FAFC]">
      <Mot7kmBackground />

      {/* Desktop Sidebar */}
      <aside
        className={`relative z-30 hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-[100dvh] shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-72'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#040813]/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-76 max-w-[86vw] h-full shadow-[0_24px_64px_rgba(4,8,19,0.88)]">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-[#050914]/88 backdrop-blur-xl border-b border-[rgba(255,255,255,0.08)]">
          <div className="flex min-h-[64px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden h-11 w-11 rounded-xl eyebrow-pill flex items-center justify-center text-[#F8FAFC] hover:bg-[rgba(255,255,255,0.08)] cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="hidden sm:flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
                <span className="text-xs font-semibold text-[#CBD5E1]">
                  {isAr ? 'مركز قيادة Mot7km · مصر (EGP)' : 'Mot7km Command Center · Egypt (EGP)'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  isDemo
                    ? 'bg-[#F3D98B]/12 text-[#F3D98B] border-[#D4AF37]/35'
                    : 'bg-[#14B8A6]/14 text-[#5EEAD4] border-[#14B8A6]/35'
                }`}
              >
                {isDemo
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
                className="min-h-[38px] px-3 rounded-xl eyebrow-pill hover:bg-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5 cursor-pointer"
                title={isAr ? 'Switch to English' : 'التبديل للعربية'}
              >
                <Globe className="h-3.5 w-3.5 text-[#7DD3FC]" />
                <span>{isAr ? 'EN' : 'عربي'}</span>
              </button>

              {user && (
                <DropdownMenu
                  trigger={
                    <button
                      type="button"
                      className="min-h-[38px] px-2.5 rounded-xl eyebrow-pill hover:bg-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#F8FAFC] flex items-center gap-2 cursor-pointer"
                    >
                      <span className="h-6 w-6 rounded-lg bg-[#188AC2]/20 border border-[#38BDF8]/35 text-[#7DD3FC] font-bold flex items-center justify-center text-[11px]">
                        {user.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="hidden sm:inline max-w-28 truncate">{user.name}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
                    </button>
                  }
                  header={
                    <div>
                      <p className="text-xs font-bold text-[#F8FAFC] truncate">{user.name}</p>
                      <p className="text-[11px] text-[#94A3B8] truncate">
                        {user.role} · <LtrNumber variant="mono">{user.email}</LtrNumber>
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
          </div>
          <ScrollHorizonDivider variant="sky" />
        </header>

        <main className="flex-1 py-6 lg:py-7">
          <ResponsiveContainer>
            <Outlet />
          </ResponsiveContainer>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
