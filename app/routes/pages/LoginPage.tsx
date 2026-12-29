import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  Globe,
  Sun,
  Moon,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { useTheme } from '../../../app/context/ThemeContext';
import Select from '../../../src/components/ui/Select';
import type { AdminRole } from '../../../src/types/superAdmin';

const LoginPage = () => {
  const { isAuthenticated, loginWithCredentials } = useAuth();
  const { locale, toggleLocale } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const isAr = locale === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [email, setEmail] = useState('owner@mot7km.store');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [demoRole, setDemoRole] = useState<AdminRole>('Owner');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const roleOptions = [
    {
      value: 'Owner',
      label: isAr ? 'Owner — المؤسس (كامل الصلاحيات)' : 'Owner — Founder (Full Access)',
    },
    {
      value: 'FinanceOps',
      label: isAr ? 'FinanceOps — مراجعة InstaPay' : 'FinanceOps — InstaPay Reviewer',
    },
    {
      value: 'SupportOnboarding',
      label: isAr ? 'SupportOnboarding — الدعم والـ AI' : 'SupportOnboarding — Support & AI',
    },
    {
      value: 'Analyst',
      label: isAr ? 'Analyst — قراءة فقط' : 'Analyst — Read-Only',
    },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await loginWithCredentials(email, password, demoRole);
    setSubmitting(false);

    if (!result.ok) {
      setError(isAr ? 'بيانات الدخول غير صحيحة.' : 'Invalid credentials.');
      return;
    }
    navigate('/', { replace: true });
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-4 py-10 text-foreground">
      {/* Mot7km Brand Ambient Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-36 -inset-e-24 h-96 w-96 rounded-full bg-[var(--accent)]/15 blur-3xl" />
        <div className="absolute -bottom-36 -inset-s-24 h-96 w-96 rounded-full bg-[var(--primary)]/15 blur-3xl" />
      </div>

      {/* Top Controls */}
      <div className="absolute top-5 inset-e-5 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleLocale}
          className="h-9 px-3 rounded-xl border border-border bg-surface/90 backdrop-blur-sm text-xs font-semibold flex items-center gap-1.5 hover:border-primary/40 cursor-pointer"
        >
          <Globe className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{isAr ? 'English' : 'العربية'}</span>
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="h-9 w-9 rounded-xl border border-border bg-surface/90 backdrop-blur-sm flex items-center justify-center hover:border-primary/40 cursor-pointer"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-600" />
          )}
        </button>
      </div>

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md">
        <div className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--card)] p-7 sm:p-8 shadow-[var(--card-shadow)]">
          {/* Mot7km Brand Top Accent Bar */}
          <div className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />

          {/* Header */}
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--surface)] p-2 shadow-[var(--card-shadow)]">
              <img
                src="/assets/logo/Mot7km_Logo.png"
                alt="Mot7km"
                className="h-full w-full object-contain"
              />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight bg-brand-gradient text-gradient">
              {isAr ? 'متحكّم — لوحة السوبر أدمن' : 'Mot7km — Super Admin'}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {isAr
                ? 'مركز القيادة التشغيلي لإدارة المطاعم وتفعيل InstaPay'
                : 'Operational command center for tenants, InstaPay & growth'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role Selector using styled Select component */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                {isAr ? 'الدور (صلاحيات RBAC)' : 'Access Role (RBAC)'}
              </label>
              <Select
                value={demoRole}
                onChange={(val) => setDemoRole(val as AdminRole)}
                options={roleOptions}
                leftIcon={<UserCheck className="h-4 w-4" />}
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                {isAr ? 'البريد الإلكتروني' : 'Admin Email'}
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 inset-s-3.5 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background ps-10 pe-3.5 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-muted-foreground absolute top-1/2 -translate-y-1/2 inset-s-3.5 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background ps-10 pe-10 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 -translate-y-1/2 inset-e-3 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient py-3 text-sm font-bold text-white shadow-md hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              <span>
                {submitting
                  ? isAr
                    ? 'جاري تسجيل الدخول...'
                    : 'Signing in...'
                  : isAr
                    ? 'دخول إلى لوحة القيادة'
                    : 'Sign In to Command Center'}
              </span>
              <ArrowIcon className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-[11px] text-muted-foreground">
          {isAr
            ? 'Mot7km Internal Operations · تسجيل الدخول محمي بسجل التدقيق'
            : 'Mot7km Internal Operations · All actions logged in AdminAuditLogs'}
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
