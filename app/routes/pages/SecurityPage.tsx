import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, Database, FolderClock, HardDrive, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../../app/context/useAuth';
import { useTranslation } from '../../../app/context/useTranslation';
import { useAppDispatch, useAppSelector } from '../../../src/store/hooks';
import {
  fetchSecurityDataThunk,
  updateAdminRoleThunk,
} from '../../../src/store/slices/superAdminSlice';
import { PageHeader } from '../../../src/components/common/header';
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
          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase whitespace-nowrap ${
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
        <LtrNumber variant="mono" className="text-xs text-[#CBD5E1] whitespace-nowrap tabular-nums">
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
        <LtrNumber variant="mono" className="text-[11px] text-[#94A3B8] whitespace-nowrap tabular-nums">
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
        <LtrNumber variant="mono" className="text-[#94A3B8] tabular-nums">
          {log.ipAddress} · {new Date(log.createdAt).toLocaleString()}
        </LtrNumber>
      ),
    },
  ];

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
