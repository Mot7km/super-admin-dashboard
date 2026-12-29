import { useEffect, useState } from 'react';
import { Activity, Database, HardDrive, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../../app/context/AuthContext';
import { useTranslation } from '../../../app/context/LanguageContext';
import { superAdminApi } from '../../../src/api/superAdminApi';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { useToast } from '../../../src/components/common/Toast';
import Select from '../../../src/components/ui/Select';
import type {
  AdminRole,
  AdminTeamMember,
  AuditLogEntry,
  SystemHealthStatus,
} from '../../../src/types/superAdmin';

const SecurityPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const isOwner = can('manage_security');

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [team, setTeam] = useState<AdminTeamMember[]>([]);
  const [health, setHealth] = useState<SystemHealthStatus | null>(null);

  const load = async () => {
    const [l, t, h] = await Promise.all([
      superAdminApi.getAuditLogs(),
      superAdminApi.getAdminTeam(),
      superAdminApi.getSystemHealth(),
    ]);
    setLogs(l);
    setTeam(t);
    setHealth(h);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      superAdminApi.getAuditLogs(),
      superAdminApi.getAdminTeam(),
      superAdminApi.getSystemHealth(),
    ]).then(([l, t, h]) => {
      if (!active) return;
      setLogs(l);
      setTeam(t);
      setHealth(h);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? 'سجل التدقيق، فريق المشرفين، وصحة النظام' : 'Audit Logs, Admin Team & System Health'}
        subtitle={
          isAr
            ? 'سجل AdminAuditLogs غير قابل للتعديل + إدارة صلاحيات الفريق + مراقبة API وSupabase'
            : 'Immutable AdminAuditLogs, RBAC team management, and infrastructure health'
        }
        icon={ShieldCheck}
        iconVariant="primary"
      />

      {health && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <TelemetryKpiCard
            title="API Status"
            value={health.apiStatus.toUpperCase()}
            subValue={`${health.apiLatencyMs}ms latency`}
            icon={Activity}
            variant="success"
            badge={{ text: 'LIVE', isLive: true }}
          />
          <TelemetryKpiCard
            title="Hangfire Jobs"
            value={`${health.hangfireQueuePending} pending`}
            subValue={`${health.hangfireFailedJobs} failed`}
            icon={Database}
            variant={health.hangfireFailedJobs > 0 ? 'warning' : 'info'}
          />
          <TelemetryKpiCard
            title="Supabase Storage"
            value={`${health.supabaseStorageUsedMb} MB`}
            subValue={`of ${health.supabaseStorageQuotaMb} MB`}
            icon={HardDrive}
            variant="primary"
            progress={{
              value: Math.round((health.supabaseStorageUsedMb / health.supabaseStorageQuotaMb) * 100),
            }}
          />
          <TelemetryKpiCard
            title="Temp menu-imports"
            value={`${health.menuImportsTempFilesCount} files`}
            icon={HardDrive}
            variant="cyan"
          />
        </div>
      )}

      {/* Admin Team RBAC */}
      <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <span>{isAr ? 'فريق المشرفين (RBAC)' : 'Admin Team (RBAC)'}</span>
        </h2>
        <div className="space-y-2">
          {team.map((member) => (
            <div
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-border text-xs"
            >
              <div>
                <p className="font-bold text-foreground">{member.name}</p>
                <p className="text-muted-foreground">{member.email}</p>
              </div>
              <div className="w-48">
                <Select
                  disabled={!isOwner}
                  value={member.role}
                  onChange={async (val) => {
                    await superAdminApi.updateAdminRole(
                      member.id,
                      val as AdminRole,
                      member.isActive
                    );
                    showToast(isAr ? 'تم تحديث الصلاحية' : 'Role updated', 'success');
                    await load();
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

      {/* Immutable Audit Logs */}
      <div className="rounded-2xl border border-border bg-surface overflow-x-auto">
        <div className="p-4 border-b border-border flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold">
            {isAr ? 'سجل التدقيق الإلزامي (AdminAuditLogs)' : 'Immutable AdminAuditLogs'}
          </h2>
        </div>
        <table className="w-full text-xs text-start">
          <thead className="border-b border-border bg-surface-subtle/50 text-muted-foreground">
            <tr>
              <th className="p-3 text-start font-semibold">Admin</th>
              <th className="p-3 text-start font-semibold">Action</th>
              <th className="p-3 text-start font-semibold">Target</th>
              <th className="p-3 text-start font-semibold">Note</th>
              <th className="p-3 text-end font-semibold">IP / Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-surface-subtle/40">
                <td className="p-3 font-semibold">
                  {log.adminName} <span className="text-muted-foreground">({log.adminRole})</span>
                </td>
                <td className="p-3 font-mono font-bold text-primary">{log.action}</td>
                <td className="p-3 font-mono">
                  {log.targetType}:{log.targetId}
                </td>
                <td className="p-3 text-muted-foreground">{log.note || '—'}</td>
                <td className="p-3 text-end font-mono text-muted-foreground">
                  {log.ipAddress} · {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SecurityPage;
