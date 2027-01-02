import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Database,
  ExternalLink,
  FolderClock,
  HardDrive,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchSecurityDataThunk,
  updateAdminRoleThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { useToast } from '../../../src/components/common/useToast';
import Select from '../../../src/components/ui/Select';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { AdminRole, SystemLogLevel } from '../../../src/types/superAdmin';

type SecurityTab = 'general_logs' | 'audit_logs' | 'team_health';

const SecurityPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const isOwner = can('manage_security');
  const dispatch = useAppDispatch();

  const auditLogs = useAppSelector((state) => state.superAdmin.auditLogs);
  const systemLogs = useAppSelector((state) => state.superAdmin.systemLogs);
  const team = useAppSelector((state) => state.superAdmin.admins);
  const health = useAppSelector((state) => state.superAdmin.systemHealth);

  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: SecurityTab =
    rawTab === 'audit_logs' || rawTab === 'team_health' ? rawTab : 'general_logs';
  const [levelFilter, setLevelFilter] = useState<SystemLogLevel | 'all'>('all');
  const [systemSearch, setSystemSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  useEffect(() => {
    void dispatch(fetchSecurityDataThunk());
  }, [dispatch]);

  const filteredSystemLogs = useMemo(() => {
    const q = systemSearch.trim().toLowerCase();
    return systemLogs.filter((l) => {
      if (levelFilter !== 'all' && l.level !== levelFilter) return false;
      if (!q) return true;
      return (
        l.event.toLowerCase().includes(q) ||
        l.message.toLowerCase().includes(q) ||
        l.source.toLowerCase().includes(q) ||
        (l.path?.toLowerCase().includes(q) ?? false) ||
        (l.ipAddress?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [systemLogs, levelFilter, systemSearch]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (log) =>
        log.adminName.toLowerCase().includes(q) ||
        log.adminRole.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.targetType.toLowerCase().includes(q) ||
        log.targetId.toLowerCase().includes(q) ||
        (log.note?.toLowerCase().includes(q) ?? false) ||
        log.ipAddress.toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const storagePct = health
    ? Math.round((health.supabaseStorageUsedMb / health.supabaseStorageQuotaMb) * 100)
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAr ? 'السجلات والأمان' : 'Logs & Security'}
        subtitle={
          isAr
            ? 'سجلات النظام والأخطاء العامة، سجل كل تعديل للمشرفين، وصحة الخادم وصلاحيات الفريق.'
            : 'System and API logs, admin action audit trail, team roles, and server health.'
        }
        icon={ShieldCheck}
        iconVariant="primary"
      />

      {/* ─── TAB 1: GENERAL SYSTEM LOGS ─────────────────────────────────────── */}
      {activeTab === 'general_logs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={systemSearch}
                onChange={(e) => setSystemSearch(e.target.value)}
                placeholder={isAr ? 'بحث بالحدث أو المسار أو الرسالة...' : 'Search event, path, message...'}
                className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#0B1226] ps-8 pe-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8] transition-colors"
              />
            </div>
            <SegmentedControl
              selectedValue={levelFilter}
              onChange={(val) => setLevelFilter(val as SystemLogLevel | 'all')}
              options={[
                { value: 'all', label: isAr ? 'الكل' : 'All' },
                { value: 'info', label: 'INFO' },
                { value: 'warn', label: 'WARN' },
                { value: 'error', label: 'ERROR' },
              ]}
            />
          </div>

          {filteredSystemLogs.length === 0 ? (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-xs text-[#94A3B8]">
              {isAr ? 'لا توجد سجلات مطابقة' : 'No matching system logs'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredSystemLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase whitespace-nowrap ${
                          log.level === 'error'
                            ? 'bg-rose-500/15 text-rose-400'
                            : log.level === 'warn'
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-sky-500/15 text-sky-400'
                        }`}
                      >
                        {log.level}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#7DD3FC] uppercase">
                        {log.source}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#F8FAFC]">{log.event}</span>
                    </div>
                    <LtrNumber
                      variant="mono"
                      className="text-[11px] text-[#94A3B8] whitespace-nowrap tabular-nums"
                    >
                      {log.durationMs !== undefined ? `${log.durationMs}ms · ` : ''}
                      {new Date(log.createdAt).toLocaleString()}
                    </LtrNumber>
                  </div>

                  <p className="mt-2 text-xs text-[#CBD5E1]">{log.message}</p>

                  {(log.path || log.statusCode !== undefined || log.ipAddress) && (
                    <div className="mt-2.5 pt-2 border-t border-[rgba(255,255,255,0.06)] flex flex-wrap items-center gap-3 text-[11px] text-[#94A3B8] tabular-nums">
                      {log.path && (
                        <LtrNumber variant="mono" className="text-[#CBD5E1]">
                          {log.path}
                        </LtrNumber>
                      )}
                      {log.statusCode !== undefined && (
                        <LtrNumber
                          variant="mono"
                          className={
                            log.statusCode >= 500
                              ? 'text-rose-400'
                              : log.statusCode >= 400
                                ? 'text-amber-400'
                                : 'text-[#5EEAD4]'
                          }
                        >
                          HTTP {log.statusCode}
                        </LtrNumber>
                      )}
                      {log.ipAddress && <LtrNumber variant="mono">{log.ipAddress}</LtrNumber>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'audit_logs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder={isAr ? 'بحث بالمشرف أو الإجراء أو الملاحظة...' : 'Search admin, action, note...'}
                className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#0B1226] ps-8 pe-3 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] outline-none focus:border-[#38BDF8] transition-colors"
              />
            </div>
            <span className="text-[11px] text-[#94A3B8] tabular-nums">
              {filteredAuditLogs.length} {isAr ? 'سجل' : 'entries'}
            </span>
          </div>

          {filteredAuditLogs.length === 0 ? (
            <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-8 text-center text-xs text-[#94A3B8]">
              {isAr ? 'لا توجد سجلات تدقيق مطابقة' : 'No matching audit logs'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 hover:border-[#38BDF8]/45 transition-colors"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#7DD3FC] font-mono text-[11px] font-semibold">
                        {log.action}
                      </span>
                      <span className="text-xs font-semibold text-[#F8FAFC]">
                        {log.adminName}{' '}
                        <span className="text-[#94A3B8] font-normal">({log.adminRole})</span>
                      </span>
                    </div>
                    <LtrNumber
                      variant="mono"
                      className="text-[11px] text-[#94A3B8] whitespace-nowrap tabular-nums"
                    >
                      {log.ipAddress} · {new Date(log.createdAt).toLocaleString()}
                    </LtrNumber>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <LtrNumber variant="mono" className="text-[#CBD5E1] tabular-nums">
                      {log.targetType}:{log.targetId}
                    </LtrNumber>
                    {log.tenantId && (
                      <Link
                        to={`/tenants/${log.tenantId}`}
                        className="inline-flex items-center gap-1 text-[#7DD3FC] hover:text-[#38BDF8] font-mono text-[11px] underline underline-offset-2"
                      >
                        <span>{log.tenantId}</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>

                  {log.note && <p className="mt-1.5 text-xs text-[#94A3B8]">{log.note}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'team_health' && (
        <div className="space-y-5">
          {health && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="font-medium">API Status</span>
                  <Activity className="h-4 w-4 text-[#5EEAD4]" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                    {health.apiStatus.toUpperCase()}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#14B8A6]/15 text-[#5EEAD4]">
                    LIVE
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
                  {health.apiLatencyMs}ms latency
                </p>
              </div>

              <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="font-medium">Hangfire Jobs</span>
                  <Database className="h-4 w-4 text-[#38BDF8]" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                    {health.hangfireQueuePending}{' '}
                    <span className="text-xs font-semibold text-[#94A3B8]">pending</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
                      health.hangfireFailedJobs > 0
                        ? 'bg-[#FBBF24]/15 text-[#FBBF24]'
                        : 'bg-[#14B8A6]/15 text-[#5EEAD4]'
                    }`}
                  >
                    {health.hangfireFailedJobs} failed
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#94A3B8]">Background worker queue</p>
              </div>

              <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="font-medium">Supabase Storage</span>
                  <HardDrive className="h-4 w-4 text-[#7DD3FC]" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                    {health.supabaseStorageUsedMb}{' '}
                    <span className="text-xs font-semibold text-[#94A3B8]">MB</span>
                  </span>
                  <span className="text-xs font-semibold text-[#7DD3FC] tabular-nums">
                    {storagePct}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[#050914] overflow-hidden">
                  <div className="h-full bg-[#38BDF8]" style={{ width: `${storagePct}%` }} />
                </div>
              </div>

              <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span className="font-medium">Temp menu-imports</span>
                  <FolderClock className="h-4 w-4 text-[#FBBF24]" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                    {health.menuImportsTempFilesCount}{' '}
                    <span className="text-xs font-semibold text-[#94A3B8]">files</span>
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#94A3B8] tabular-nums">
                  Quota: {health.supabaseStorageQuotaMb} MB
                </p>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-[rgba(255,255,255,0.09)] bg-[#070D1D]/90 p-4 sm:p-5">
            <div className="flex items-center justify-between pb-2.5 mb-1 border-b border-[rgba(255,255,255,0.08)]">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#38BDF8]" />
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  {isAr ? 'فريق المشرفين (RBAC)' : 'Admin Team (RBAC)'}
                </h2>
              </div>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">
                {team.length} {isAr ? 'مشرف' : 'admins'}
              </span>
            </div>

            <div className="divide-y divide-[rgba(255,255,255,0.06)]">
              {team.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-lg hover:bg-[rgba(255,255,255,0.04)] transition-colors text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          member.isActive ? 'bg-[#14B8A6]' : 'bg-[#64748B]'
                        }`}
                      />
                      <p className="font-semibold text-[#F8FAFC] truncate">{member.name}</p>
                    </div>
                    <LtrNumber variant="mono" className="text-[11px] text-[#94A3B8] ps-4 block">
                      {member.email}
                    </LtrNumber>
                  </div>
                  <div className="w-48 shrink-0">
                    <Select
                      disabled={!isOwner}
                      value={member.role}
                      onChange={async (val) => {
                        await dispatch(
                          updateAdminRoleThunk({
                            id: member.id,
                            role: val as AdminRole,
                            isActive: member.isActive,
                          })
                        );
                        showToast(isAr ? 'تم تحديث الصلاحية' : 'Role updated', 'success');
                      }}
                      options={[
                        { value: 'Owner', label: 'Owner' },
                        { value: 'FinanceOps', label: 'FinanceOps' },
                        { value: 'SupportOnboarding', label: 'SupportOnboarding' },
                        { value: 'Analyst', label: 'Analyst' },
                      ]}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SecurityPage;
