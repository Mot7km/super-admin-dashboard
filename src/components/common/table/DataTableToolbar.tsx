import { type ReactNode, type FC } from 'react';
import {
  Search,
  X,
  Download,
  FilterX,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { useTranslation } from '../../../../app/context/useTranslation';
import LtrNumber from '../../ui/LtrNumber';
import type {
  DataTableSearchConfig,
  DataTableFilterConfig,
  DataTablePrimaryAction,
  DataTableSecondaryAction,
  DataTableBatchAction,
  DataTableDensity,
} from './table.types';

interface DataTableToolbarProps<TData> {
  search?: DataTableSearchConfig | false;
  searchValue: string;
  onSearchChange: (val: string) => void;
  filters?: DataTableFilterConfig[];
  onClearAllFilters?: () => void;
  hasActiveFilters?: boolean;
  primaryAction?: DataTablePrimaryAction;
  secondaryActions?: DataTableSecondaryAction[];
  selectedRows: TData[];
  onClearSelection?: () => void;
  batchActions?: DataTableBatchAction<TData>[];
  density: DataTableDensity;
  onDensityChange?: (d: DataTableDensity) => void;
  enableDensitySwitcher?: boolean;
  onExport?: (format: 'csv' | 'json') => void;
  totalCountBadge?: string;
  title?: string;
  subtitle?: string;
  customFilterSlot?: ReactNode;
}

export const DataTableToolbar = <TData,>({
  search,
  searchValue,
  onSearchChange,
  filters = [],
  onClearAllFilters,
  hasActiveFilters = false,
  primaryAction,
  secondaryActions = [],
  selectedRows,
  onClearSelection,
  batchActions = [],
  density,
  onDensityChange,
  enableDensitySwitcher = true,
  onExport,
  totalCountBadge,
  title,
  subtitle,
  customFilterSlot,
}: DataTableToolbarProps<TData>): ReturnType<FC> => {
  const { isRtl } = useTranslation();
  const selectedCount = selectedRows.length;

  return (
    <div className="space-y-3 pb-2">
      {(title || subtitle || totalCountBadge) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div>
            {title && (
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-[#F8FAFC]">{title}</h3>
                {totalCountBadge && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-[#38BDF8]/12 text-[#7DD3FC] border border-[#38BDF8]/30">
                    <LtrNumber variant="mono">{totalCountBadge}</LtrNumber>
                  </span>
                )}
              </div>
            )}
            {subtitle && <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>}
          </div>
        </div>
      )}

      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#106BA3]/16 border border-[#38BDF8]/35">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8] animate-pulse" />
            <span className="text-xs font-bold text-[#F8FAFC]">
              {isRtl ? (
                <>
                  تم تحديد{' '}
                  <LtrNumber variant="mono" className="text-[#7DD3FC] font-black">
                    {selectedCount}
                  </LtrNumber>{' '}
                  عنصر
                </>
              ) : (
                <>
                  <LtrNumber variant="mono" className="text-[#7DD3FC] font-black">
                    {selectedCount}
                  </LtrNumber>{' '}
                  row{selectedCount > 1 ? 's' : ''} selected
                </>
              )}
            </span>
            {onClearSelection && (
              <button
                type="button"
                onClick={onClearSelection}
                className="text-[11px] font-semibold text-[#94A3B8] hover:text-[#F8FAFC] underline cursor-pointer ms-1"
              >
                {isRtl ? 'إلغاء التحديد' : 'Deselect all'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {batchActions.map((action) => {
              const Icon = action.icon;
              const isDanger = action.variant === 'danger';
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => action.onClick(selectedRows)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    isDanger ? 'btn-danger' : 'btn-secondary'
                  }`}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Filter & Action Bar */}
      {(search !== false ||
        filters.length > 0 ||
        Boolean(customFilterSlot) ||
        hasActiveFilters ||
        (enableDensitySwitcher && Boolean(onDensityChange)) ||
        Boolean(onExport) ||
        secondaryActions.length > 0 ||
        Boolean(primaryAction)) && (
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {search !== false && (
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute top-1/2 -translate-y-1/2 inset-s-3 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                typeof search === 'object' && search.placeholder
                  ? search.placeholder
                  : isRtl
                    ? 'بحث في السجلات...'
                    : 'Search records...'
              }
              className="w-full min-h-[40px] rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#0B1226] py-2 ps-9 pe-8 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8] transition-all"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 -translate-y-1/2 inset-e-2.5 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                title={isRtl ? 'مسح البحث' : 'Clear search'}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {filters.map((filter) => {
            const Icon = filter.icon;
            const isFilterActive = filter.value !== 'all' && filter.value !== '';
            return (
              <div key={filter.id} className="relative inline-flex items-center">
                {Icon && (
                  <Icon className="absolute pointer-events-none inset-s-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
                )}
                <select
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                  className={`appearance-none min-h-[40px] rounded-xl border bg-[#0B1226] py-2 text-xs font-medium text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8] cursor-pointer transition-all ${
                    Icon ? 'ps-8 pe-7' : 'ps-3 pe-7'
                  } ${
                    isFilterActive
                      ? 'border-[#38BDF8]/45 bg-[#106BA3]/16 text-[#7DD3FC] font-bold'
                      : 'border-[rgba(255,255,255,0.14)]'
                  }`}
                >
                  <option value="all">{filter.label}</option>
                  {filter.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} {opt.count !== undefined ? `(${opt.count})` : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 -translate-y-1/2 inset-e-2 h-3.5 w-3.5 text-[#94A3B8]" />
              </div>
            );
          })}

          {customFilterSlot}

          {hasActiveFilters && onClearAllFilters && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="btn-secondary min-h-[40px] inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              title={isRtl ? 'إعادة ضبط كل التصنيفات' : 'Reset all filters'}
            >
              <FilterX className="h-3.5 w-3.5" />
              <span>{isRtl ? 'إعادة ضبط' : 'Reset'}</span>
            </button>
          )}

          {enableDensitySwitcher && onDensityChange && (
            <div className="inline-flex items-center p-0.5 rounded-xl border border-[rgba(255,255,255,0.10)] bg-[#060B18]">
              <button
                type="button"
                onClick={() => onDensityChange('compact')}
                className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                  density === 'compact'
                    ? 'bg-gradient-to-r from-[#106BA3] to-[#188AC2] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
                title="Compact density"
              >
                {isRtl ? 'مضغوط' : 'Compact'}
              </button>
              <button
                type="button"
                onClick={() => onDensityChange('normal')}
                className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                  density === 'normal'
                    ? 'bg-gradient-to-r from-[#106BA3] to-[#188AC2] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
                title="Normal density"
              >
                {isRtl ? 'عادي' : 'Normal'}
              </button>
            </div>
          )}

          {onExport && (
            <button
              type="button"
              onClick={() => onExport('csv')}
              className="btn-secondary min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
              title={isRtl ? 'تصدير كملف CSV' : 'Export to CSV'}
            >
              <Download className="h-3.5 w-3.5 text-[#7DD3FC]" />
              <span>{isRtl ? 'تصدير' : 'Export'}</span>
            </button>
          )}

          {secondaryActions.map((sec, idx) => {
            const SecIcon = sec.icon;
            return (
              <button
                key={`sec-act-${idx}`}
                type="button"
                onClick={sec.onClick}
                className="btn-secondary min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                {SecIcon && <SecIcon className="h-3.5 w-3.5" />}
                <span>{sec.label}</span>
              </button>
            );
          })}

          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="btn-primary min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0"
            >
              {primaryAction.icon ? (
                <primaryAction.icon className="h-4 w-4" />
              ) : (
                <SlidersHorizontal className="h-4 w-4" />
              )}
              <span>{primaryAction.label}</span>
              {primaryAction.badge && (
                <span className="ms-1 px-1.5 py-0.5 text-[10px] rounded-md bg-white/20 text-white font-bold">
                  <LtrNumber variant="mono">{primaryAction.badge}</LtrNumber>
                </span>
              )}
            </button>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
