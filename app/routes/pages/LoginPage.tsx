import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  Globe,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import Select from '../../../src/components/ui/Select';
import { Mot7kmBackground } from '../../../src/components/ui/Mot7kmBackground';
import { SpotlightCard } from '../../../src/components/ui/SpotlightCard';
import type { AdminRole } from '../../../src/types/superAdmin';

const LoginPage = () => {
  const { isAuthenticated, loginWithCredentials } = useAuth();
  const { locale, toggleLocale } = useTranslation();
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
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-x-clip bg-[#050914] px-4 py-10 text-[#F8FAFC] safe-padding">
      <Mot7kmBackground />

      {/* Top Language Control ONLY (No Light/Dark toggle per DESIGN.md v3.0) */}
      <div className="absolute top-5 inset-e-5 z-20 flex items-center gap-2 pt-safe">
        <button
          type="button"
          onClick={toggleLocale}
          className="min-h-[40px] px-3.5 rounded-xl eyebrow-pill backdrop-blur-md text-xs font-semibold text-[#F8FAFC] flex items-center gap-2 hover:bg-[rgba(255,255,255,0.08)] cursor-pointer"
        >
          <Globe className="h-3.5 w-3.5 text-[#7DD3FC]" />
          <span>{isAr ? 'English' : 'العربية'}</span>
        </button>
      </div>

      {/* Obsidian Sky Bezel Login Card */}
      <div className="relative z-10 w-full max-w-md">
        <SpotlightCard variant="sky" radiusClass="rounded-[24px]" innerRadiusClass="rounded-[22.5px]">
          <div className="p-7 sm:p-8">
            <div className="mb-7 flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#0A1124] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                <img
                  src="/assets/logo/Mot7km_Logo.png"
                  alt="Mot7km"
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="eyebrow-pill eyebrow-latin px-3 py-1 rounded-full text-[#7DD3FC] mb-2.5">
                {isAr ? 'لوحة السوبر أدمن' : 'Mot7km Control Plane'}
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold heading-metallic pb-[0.12em] -mb-[0.12em]">
                {isAr ? 'متحكم — دخول الإدارة العليا' : 'Mot7km — Super Admin'}
              </h1>
              <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                {isAr
                  ? 'مركز القيادة التشغيلي لإدارة المطاعم، تفعيل InstaPay، والتحكم بموقع mot7km.store'
                  : 'Operational command center for tenants, InstaPay verification & mot7km.store CMS'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  {isAr ? 'الدور (صلاحيات RBAC)' : 'Access Role (RBAC)'}
                </label>
                <Select
                  value={demoRole}
                  onChange={(val) => setDemoRole(val as AdminRole)}
                  options={roleOptions}
                  leftIcon={<UserCheck className="h-4 w-4 text-[#7DD3FC]" />}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  {isAr ? 'البريد الإلكتروني' : 'Admin Email'}
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#94A3B8] absolute top-1/2 -translate-y-1/2 inset-s-3.5 pointer-events-none" />
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] ps-10 pe-3.5 py-2.5 text-sm text-[#F8FAFC] outline-none transition-colors focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  {isAr ? 'كلمة المرور' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#94A3B8] absolute top-1/2 -translate-y-1/2 inset-s-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] ps-10 pe-11 py-2.5 text-sm text-[#F8FAFC] outline-none transition-colors focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 -translate-y-1/2 inset-e-2.5 h-8 w-8 flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/12 px-3.5 py-2.5 text-xs font-medium text-[#FDA4AF]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary mt-2 w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold cursor-pointer"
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
        </SpotlightCard>

        <p className="mt-5 text-center text-[11px] text-[#64748B]">
          {isAr
            ? 'Mot7km Internal Operations · جميع الإجراءات مسجّلة في AdminAuditLogs'
            : 'Mot7km Internal Operations · All actions logged in AdminAuditLogs'}
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
