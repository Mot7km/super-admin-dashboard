import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, Database, HardDrive, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchSecurityDataThunk,
  updateAdminRoleThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
import { TelemetryKpiCard } from '../../../src/components/common/kpi/TelemetryKpiCard';
import { useToast } from '../../../src/components/common/useToast';
import { DataTable, type DataTableColumn } from '../../../src/components/common/table';
import Select from '../../../src/components/ui/Select';
import SegmentedControl from '../../../src/components/ui/SegmentedControl';
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { AdminRole, SystemLogEntry, SystemLogLevel } from '../../../src/types/superAdmin';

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

  useEffect(() => {
    void dispatch(fetchSecurityDataThunk());
  }, [dispatch]);

  const filteredSystemLogs = useMemo(() => {
    if (levelFilter === 'all') return systemLogs;
    return systemLogs.filter((l) => l.level === levelFilter);
  }, [systemLogs, levelFilter]);

  const systemLogColumns: DataTableColumn<SystemLogEntry>[] = [
    {
      id: 'level',
      header: isAr ? 'المستوى' : 'Level',
      accessorKey: 'level',
      sortable: true,
      cell: ({ row }) => (
        <span
          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold uppercase whitespace-nowrap ${
            row.level === 'error'
              ? 'bg-rose-500/15 text-rose-400'
              : row.level === 'warn'
                ? 'bg-amber-500/15 text-amber-400'
                : 'bg-sky-500/15 text-sky-400'
          }`}
        >
          {row.level}
        </span>
      ),
    },
    {
      id: 'source',
      header: isAr ? 'المصدر' : 'Source',
      accessorKey: 'source',
      sortable: true,
      cell: ({ row }) => (
        <span className="font-mono text-xs text-[#7DD3FC] uppercase">{row.source}</span>
      ),
    },
    {
      id: 'event',
      header: isAr ? 'الحدث والرسالة' : 'Event & Message',
      accessorKey: 'event',
      minWidth: '240px',
      cell: ({ row }) => (
        <div>
          <p className="font-mono text-xs font-bold text-[#F8FAFC]">{row.event}</p>
          <p className="text-xs text-[#94A3B8] mt-0.5">{row.message}</p>
        </div>
      ),
    },
    {
      id: 'path',
      header: isAr ? 'المسار / الحالة' : 'Path / Status',
      cell: ({ row }) => (
        <LtrNumber variant="mono" className="text-xs text-[#CBD5E1] whitespace-nowrap">
          {row.path || '—'} {row.statusCode ? `(${row.statusCode})` : ''}
        </LtrNumber>
      ),
    },
    {
      id: 'time',
      header: isAr ? 'الوقت' : 'Time',
      align: 'end',
      accessorKey: 'createdAt',
      sortable: true,
      cell: ({ row }) => (
        <LtrNumber variant="mono" className="text-[11px] text-[#94A3B8] whitespace-nowrap">
          {row.durationMs ? `${row.durationMs}ms · ` : ''}
          {new Date(row.createdAt).toLocaleString()}
        </LtrNumber>
      ),
    },
  ];

  const auditLogColumns: DataTableColumn<(typeof auditLogs)[number]>[] = [
    {
      id: 'admin',
      header: 'Admin',
      accessorKey: 'adminName',
      sortable: true,
      minWidth: '170px',
      cell: ({ row: log }) => (
        <span className="font-semibold text-[#F8FAFC]">
          {log.adminName} <span className="text-[#94A3B8]">({log.adminRole})</span>
        </span>
      ),
    },
    {
      id: 'action',
      header: 'Action',
      accessorKey: 'action',
      sortable: true,
      cell: ({ row: log }) => (
        <LtrNumber variant="mono" className="font-bold text-[#7DD3FC]">
          {log.action}
        </LtrNumber>
      ),
    },
    {
      id: 'target',
      header: 'Target',
      accessorKey: 'targetId',
      cell: ({ row: log }) => (
        <LtrNumber variant="mono" className="text-[#CBD5E1]">
          {log.targetType}:{log.targetId}
        </LtrNumber>
      ),
    },
    {
      id: 'note',
      header: 'Note',
      accessorKey: 'note',
      cell: ({ row: log }) => <span className="text-[#94A3B8]">{log.note || '—'}</span>,
    },
    {
      id: 'time',
      header: 'IP / Time',
      align: 'end',
      accessorKey: 'createdAt',
      sortable: true,
      cell: ({ row: log }) => (
        <LtrNumber variant="mono" className="text-[#94A3B8]">
          {log.ipAddress} · {new Date(log.createdAt).toLocaleString()}
        </LtrNumber>
      ),
    },
  ];

  return (
    <div className="space-y-6">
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
          <div className="flex justify-end">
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

          <DataTable
            title={isAr ? 'سجلات النظام والـ API والـ Webhooks' : 'General System, API & Webhook Logs'}
            data={filteredSystemLogs}
            columns={systemLogColumns}
            keyExtractor={(log) => log.id}
            maxHeight="58dvh"
            mobileCards
            search={{
              placeholder: isAr ? 'بحث بالحدث أو المسار أو الرسالة...' : 'Search event, path, message...',
            }}
            pagination={{ pageSize: 10, pageSizeOptions: [10, 25, 50] }}
          />
        </div>
      )}

      {activeTab === 'audit_logs' && (
        <DataTable
          title={isAr ? 'سجل التدقيق الإلزامي (AdminAuditLogs)' : 'Immutable AdminAuditLogs'}
          data={auditLogs}
          columns={auditLogColumns}
          keyExtractor={(log) => log.id}
          enableSelection
          stickyFirstColumn
          maxHeight="58dvh"
          mobileCards
          search={{
            placeholder: isAr ? 'بحث بالمشرف أو الإجراء أو الملاحظة...' : 'Search admin, action, note...',
          }}
          pagination={{ pageSize: 10, pageSizeOptions: [10, 25, 50, 100] }}
        />
      )}

      {activeTab === 'team_health' && (
        <div className="space-y-6">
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
                  value: Math.round(
                    (health.supabaseStorageUsedMb / health.supabaseStorageQuotaMb) * 100
                  ),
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

          <div className="surface-card rounded-[20px] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
              <Users className="h-4 w-4 text-[#38BDF8]" />
              <span>{isAr ? 'فريق المشرفين (RBAC)' : 'Admin Team (RBAC)'}</span>
            </h2>
            <div className="space-y-2">
              {team.map((member) => (
                <div
                  key={member.id}
                  className="glass-obsidian-recessed flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#F8FAFC]">{member.name}</p>
                    <LtrNumber variant="mono" className="text-[#94A3B8]">
                      {member.email}
                    </LtrNumber>
                  </div>
                  <div className="w-48">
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
