import { useEffect } from 'react';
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
import LtrNumber from '../../../src/components/ui/LtrNumber';
import type { AdminRole } from '../../../src/types/superAdmin';

const SecurityPage = () => {
  const { locale } = useTranslation();
  const isAr = locale === 'ar';
  const { can } = useAuth();
  const { showToast } = useToast();
  const isOwner = can('manage_security');
  const dispatch = useAppDispatch();

  const logs = useAppSelector((state) => state.superAdmin.auditLogs);
  const team = useAppSelector((state) => state.superAdmin.admins);
  const health = useAppSelector((state) => state.superAdmin.systemHealth);

  useEffect(() => {
    void dispatch(fetchSecurityDataThunk());
  }, [dispatch]);

  const logColumns: DataTableColumn<(typeof logs)[number]>[] = [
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

      {/* Immutable Audit Logs */}
      <DataTable
        title={isAr ? 'سجل التدقيق الإلزامي (AdminAuditLogs)' : 'Immutable AdminAuditLogs'}
        data={logs}
        columns={logColumns}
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
    </div>
  );
};

export default SecurityPage;
