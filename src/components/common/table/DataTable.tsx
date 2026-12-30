import { useState, useMemo, useCallback, type FC } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Inbox, Check, Minus } from 'lucide-react';
import { useTranslation } from '../../../../app/context/useTranslation';
import { DataTableToolbar } from './DataTableToolbar';
import { DataTablePagination } from './DataTablePagination';
import { DataTableSkeleton } from './DataTableSkeleton';
import type {
  DataTableProps,
  DataTableColumn,
  DataTableSortDirection,
  DataTableDensity,
} from './table.types';

const CHECKBOX_BASE =
  'h-4 w-4 rounded-md border flex items-center justify-center transition cursor-pointer';
const CHECKBOX_ON = 'bg-[#188AC2] border-[#38BDF8]/60 text-white';
const CHECKBOX_OFF = 'border-[rgba(255,255,255,0.22)] hover:border-[#38BDF8]/60 bg-[#050914]';

export const DataTable = <TData,>({
  data,
  columns,
  keyExtractor,
  title,
  subtitle,
  search,
  hideToolbar = false,
  filters = [],
  primaryAction,
  secondaryActions,
  enableSelection = false,
  selectedRowKeys: controlledSelectedKeys,
  onSelectionChange,
  batchActions = [],
  sortKey: controlledSortKey,
  sortDirection: controlledSortDirection,
  onSortChange,
  pagination = {
    page: 1,
    pageSize: 10,
    onChange: () => {},
  },
  isLoading = false,
  emptyState,
  onRowClick,
  rowClassName,
  onExport,
  enableDensitySwitcher = true,
  initialDensity = 'normal',
  totalCountBadge,
  stickyFirstColumn = true,
  maxHeight,
  mobileCards = true,
}: DataTableProps<TData>): ReturnType<FC> => {
  const { isRtl } = useTranslation();

  const [internalSearch, setInternalSearch] = useState('');
  const [internalDensity, setInternalDensity] = useState<DataTableDensity>(initialDensity);
  const [internalSortKey, setInternalSortKey] = useState<string | undefined>(undefined);
  const [internalSortDir, setInternalSortDir] = useState<DataTableSortDirection>('asc');
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<string[]>([]);
  const [internalPage, setInternalPage] = useState<number>(1);
  const [internalPageSize, setInternalPageSize] = useState<number>(10);

  const isSearchConfigObject = typeof search === 'object' && search !== null;
  const isSearchControlled =
    isSearchConfigObject && search.value !== undefined && search.onChange !== undefined;
  const currentSearch =
    (isSearchControlled && isSearchConfigObject ? search.value : internalSearch) || '';

  const handleSearchChange = useCallback(
    (val: string) => {
      if (isSearchControlled && isSearchConfigObject) {
        search.onChange?.(val);
      } else {
        setInternalSearch(val);
        setInternalPage(1);
      }
    },
    [isSearchControlled, isSearchConfigObject, search]
  );

  const isSortControlled = controlledSortKey !== undefined;
  const activeSortKey = isSortControlled ? controlledSortKey : internalSortKey;
  const activeSortDir = isSortControlled ? controlledSortDirection || 'asc' : internalSortDir;

  const handleSortToggle = (colId: string) => {
    let nextDir: DataTableSortDirection = 'asc';
    if (activeSortKey === colId) {
      nextDir = activeSortDir === 'asc' ? 'desc' : 'asc';
    }
    if (isSortControlled) {
      onSortChange?.(colId, nextDir);
    } else {
      setInternalSortKey(colId);
      setInternalSortDir(nextDir);
    }
  };

  const isSelectionControlled = controlledSelectedKeys !== undefined;
  const selectedKeys = isSelectionControlled ? controlledSelectedKeys : internalSelectedKeys;

  const setSelectedKeysInternal = useCallback(
    (newKeys: string[]) => {
      const selectedRows = data.filter((row) => newKeys.includes(keyExtractor(row)));
      if (!isSelectionControlled) setInternalSelectedKeys(newKeys);
      onSelectionChange?.(newKeys, selectedRows);
    },
    [isSelectionControlled, data, keyExtractor, onSelectionChange]
  );

  const hasActiveFilters = useMemo(
    () =>
      filters.some((f) => f.value !== 'all' && f.value !== '') || currentSearch.trim().length > 0,
    [filters, currentSearch]
  );

  const handleClearAllFilters = useCallback(() => {
    filters.forEach((f) => f.onChange('all'));
    handleSearchChange('');
  }, [filters, handleSearchChange]);

  const cellPaddingClass = {
    compact: 'py-2 px-3.5',
    normal: 'py-3 px-4',
    spacious: 'py-4 px-5',
  }[internalDensity];

  const processedData = useMemo(() => {
    let list = [...data];

    if (!isSearchControlled && currentSearch.trim()) {
      const q = currentSearch.toLowerCase().trim();
      list = list.filter((row) =>
        columns.some((col) => {
          if (!col.accessorKey) return false;
          const val = row[col.accessorKey];
          if (val === null || val === undefined) return false;
          return String(val).toLowerCase().includes(q);
        })
      );
    }

    if (!isSortControlled && activeSortKey) {
      const col = columns.find((c) => c.id === activeSortKey);
      if (col && col.accessorKey) {
        const key = col.accessorKey;
        list.sort((a, b) => {
          const valA = a[key];
          const valB = b[key];
          if (valA === valB) return 0;
          if (valA === null || valA === undefined) return 1;
          if (valB === null || valB === undefined) return -1;
          const comp =
            typeof valA === 'number' && typeof valB === 'number'
              ? valA - valB
              : String(valA).localeCompare(String(valB));
          return activeSortDir === 'asc' ? comp : -comp;
        });
      }
    }
    return list;
  }, [data, columns, isSearchControlled, currentSearch, isSortControlled, activeSortKey, activeSortDir]);

  const isPaginationEnabled = pagination !== false;
  const isPaginationObject = typeof pagination === 'object' && pagination !== null;

  const currentPage =
    isPaginationEnabled && isPaginationObject && pagination.page !== undefined
      ? pagination.page
      : internalPage;
  const currentPageSize =
    isPaginationEnabled && isPaginationObject && pagination.pageSize !== undefined
      ? pagination.pageSize
      : internalPageSize;
  const totalRows =
    isPaginationEnabled && isPaginationObject && pagination.total !== undefined
      ? pagination.total
      : processedData.length;

  const paginatedData = useMemo(() => {
    if (!isPaginationEnabled) return processedData;
    if (isPaginationObject && pagination.total !== undefined) return processedData;
    const start = (currentPage - 1) * currentPageSize;
    return processedData.slice(start, start + currentPageSize);
  }, [isPaginationEnabled, isPaginationObject, pagination, processedData, currentPage, currentPageSize]);

  const handlePageChange = useCallback(
    (newPage: number, newPageSize: number) => {
      if (isPaginationEnabled && isPaginationObject && pagination.onChange) {
        pagination.onChange(newPage, newPageSize);
      }
      setInternalPage(newPage);
      setInternalPageSize(newPageSize);
    },
    [isPaginationEnabled, isPaginationObject, pagination]
  );

  const selectedRows = useMemo(
    () => data.filter((row) => selectedKeys.includes(keyExtractor(row))),
    [data, selectedKeys, keyExtractor]
  );

  const pageRowKeys = useMemo(
    () => paginatedData.map((row) => keyExtractor(row)),
    [paginatedData, keyExtractor]
  );

  const isAllPageSelected =
    pageRowKeys.length > 0 && pageRowKeys.every((k) => selectedKeys.includes(k));
  const isSomePageSelected = pageRowKeys.some((k) => selectedKeys.includes(k)) && !isAllPageSelected;

  const handleToggleSelectAll = () => {
    if (isAllPageSelected) {
      setSelectedKeysInternal(selectedKeys.filter((k) => !pageRowKeys.includes(k)));
    } else {
      setSelectedKeysInternal(Array.from(new Set([...selectedKeys, ...pageRowKeys])));
    }
  };

  const handleToggleRow = (rowKey: string) => {
    if (selectedKeys.includes(rowKey)) {
      setSelectedKeysInternal(selectedKeys.filter((k) => k !== rowKey));
    } else {
      setSelectedKeysInternal([...selectedKeys, rowKey]);
    }
  };

  const alignOf = (col: DataTableColumn<TData>) =>
    ({ start: 'text-start', center: 'text-center', end: 'text-end' })[col.align || 'start'];

  const renderCell = (col: DataTableColumn<TData>, row: TData, index: number) => {
    const cellValue = col.accessorKey ? row[col.accessorKey] : undefined;
    if (col.cell) return col.cell({ row, index, value: cellValue });
    return (
      <span className="text-[#F8FAFC] font-medium">
        {cellValue !== undefined && cellValue !== null ? String(cellValue) : '—'}
      </span>
    );
  };

  const headerLabel = (col: DataTableColumn<TData>) =>
    typeof col.header === 'string' ? col.header : (col.mobileLabel ?? '');

  const renderHeaderContent = (col: DataTableColumn<TData>, isSorted: boolean) =>
    typeof col.header === 'function'
      ? col.header({
          column: col,
          isSorted,
          sortDirection: isSorted ? activeSortDir : undefined,
        })
      : col.header;

  const showCards = mobileCards;
  const stickyEdge = 'sticky z-10';
  const pinnedDataStart = enableSelection ? 'start-10' : 'start-0';

  return (
    <div className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3">
      {!hideToolbar && (
        <DataTableToolbar
          search={search}
          searchValue={currentSearch}
          onSearchChange={handleSearchChange}
          filters={filters}
          onClearAllFilters={handleClearAllFilters}
          hasActiveFilters={hasActiveFilters}
          primaryAction={primaryAction}
          secondaryActions={secondaryActions}
          selectedRows={selectedRows}
          onClearSelection={() => setSelectedKeysInternal([])}
          batchActions={batchActions}
          density={internalDensity}
          onDensityChange={setInternalDensity}
          enableDensitySwitcher={enableDensitySwitcher}
          onExport={onExport}
          totalCountBadge={totalCountBadge}
          title={title}
          subtitle={subtitle}
        />
      )}

      <div>
        {/* Desktop / tablet table */}
        <div
          className={`${showCards ? 'hidden md:block' : ''} overflow-auto rounded-xl border border-[rgba(255,255,255,0.06)]`}
          style={maxHeight ? { maxHeight } : undefined}
        >
          <table className="w-full text-start border-separate border-spacing-0 text-xs">
            <thead>
              <tr className="text-[#94A3B8] text-[11px] font-semibold select-none">
                {enableSelection && (
                  <th
                    scope="col"
                    className={`sticky top-0 ${
                      stickyFirstColumn ? 'start-0 z-30' : 'z-20'
                    } bg-[#0A1124] border-b border-[rgba(255,255,255,0.08)] py-2.5 px-4 w-10 text-center`}
                  >
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className={`${CHECKBOX_BASE} ${
                        isAllPageSelected || isSomePageSelected ? CHECKBOX_ON : CHECKBOX_OFF
                      }`}
                      aria-label="Select all rows"
                    >
                      {isAllPageSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      {isSomePageSelected && <Minus className="h-3 w-3 stroke-[3]" />}
                    </button>
                  </th>
                )}

                {columns.map((col, cIdx) => {
                  const isSortable = col.sortable ?? false;
                  const isSorted = activeSortKey === col.id;
                  const pinned = stickyFirstColumn && cIdx === 0;
                  return (
                    <th
                      key={col.id}
                      scope="col"
                      style={{ width: col.width, minWidth: col.minWidth }}
                      className={`sticky top-0 ${
                        pinned
                          ? `${pinnedDataStart} z-30 border-e border-[rgba(255,255,255,0.06)]`
                          : 'z-20'
                      } bg-[#0A1124] border-b border-[rgba(255,255,255,0.08)] py-2.5 px-4 ${alignOf(col)} ${col.className || ''}`}
                    >
                      {isSortable ? (
                        <button
                          type="button"
                          onClick={() => handleSortToggle(col.id)}
                          className="group/sort inline-flex items-center gap-1.5 hover:text-[#F8FAFC] transition cursor-pointer"
                        >
                          <span>{renderHeaderContent(col, isSorted)}</span>
                          <span className="shrink-0 text-[#64748B] group-hover/sort:text-[#F8FAFC]">
                            {isSorted ? (
                              activeSortDir === 'asc' ? (
                                <ArrowUp className="h-3.5 w-3.5 text-[#38BDF8]" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 text-[#38BDF8]" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-50 group-hover/sort:opacity-100" />
                            )}
                          </span>
                        </button>
                      ) : (
                        <span>{renderHeaderContent(col, isSorted)}</span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>

            {isLoading ? (
              <DataTableSkeleton
                columns={columns}
                density={internalDensity}
                enableSelection={enableSelection}
              />
            ) : (
              <tbody>
                {paginatedData.map((row, rIdx) => {
                  const rowKey = keyExtractor(row);
                  const isSelected = selectedKeys.includes(rowKey);
                  const customClass = rowClassName ? rowClassName(row, rIdx) : '';
                  const rowBg = isSelected ? 'bg-[#0E2238]' : 'bg-[#0A1124]';

                  return (
                    <tr
                      key={rowKey}
                      onClick={() => onRowClick?.(row, rIdx)}
                      className={`group transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${customClass}`}
                    >
                      {enableSelection && (
                        <td
                          className={`${cellPaddingClass} w-10 text-center border-b border-[rgba(255,255,255,0.05)] ${rowBg} group-hover:bg-[#0F1830] ${
                            stickyFirstColumn ? `${stickyEdge} start-0` : ''
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleRow(rowKey)}
                            className={`${CHECKBOX_BASE} ${isSelected ? CHECKBOX_ON : CHECKBOX_OFF}`}
                            aria-label={`Select row ${rowKey}`}
                          >
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </button>
                        </td>
                      )}

                      {columns.map((col, cIdx) => {
                        const pinned = stickyFirstColumn && cIdx === 0;
                        return (
                          <td
                            key={`cell-${rowKey}-${col.id}`}
                            style={{ width: col.width, minWidth: col.minWidth }}
                            className={`${cellPaddingClass} ${alignOf(col)} whitespace-nowrap border-b border-[rgba(255,255,255,0.05)] ${rowBg} group-hover:bg-[#0F1830] ${
                              pinned
                                ? `${stickyEdge} ${pinnedDataStart} border-e border-[rgba(255,255,255,0.06)]`
                                : ''
                            } ${col.className || ''}`}
                          >
                            {renderCell(col, row, rIdx)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>

        {/* Mobile cards */}
        {showCards && !isLoading && paginatedData.length > 0 && (
          <div className="md:hidden space-y-2.5">
            {paginatedData.map((row, rIdx) => {
              const rowKey = keyExtractor(row);
              const isSelected = selectedKeys.includes(rowKey);
              const [titleCol, ...restCols] = columns;
              const bodyCols = restCols.filter((c) => !c.hideOnMobile);
              return (
                <div
                  key={`card-${rowKey}`}
                  onClick={() => onRowClick?.(row, rIdx)}
                  className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                    isSelected
                      ? 'border-[#38BDF8]/45 bg-[#0E2238]'
                      : 'border-[rgba(255,255,255,0.08)] bg-[#0A1124]'
                  } ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {(titleCol || enableSelection) && (
                    <div className="flex items-start justify-between gap-2.5 text-sm">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        {enableSelection && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleRow(rowKey);
                            }}
                            className={`${CHECKBOX_BASE} mt-0.5 shrink-0 ${
                              isSelected ? CHECKBOX_ON : CHECKBOX_OFF
                            }`}
                            aria-label={`Select row ${rowKey}`}
                          >
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </button>
                        )}
                        <div className="min-w-0 flex-1">
                          {titleCol && renderCell(titleCol, row, rIdx)}
                        </div>
                      </div>
                    </div>
                  )}
                  <dl className="space-y-1.5">
                    {bodyCols.map((col) => {
                      const label = headerLabel(col);
                      return (
                        <div
                          key={`m-${rowKey}-${col.id}`}
                          className="flex items-center justify-between gap-3 text-xs"
                        >
                          {label && <dt className="text-[#94A3B8] shrink-0">{label}</dt>}
                          <dd className={`min-w-0 text-[#F8FAFC] ${label ? 'text-end' : 'w-full'}`}>
                            {renderCell(col, row, rIdx)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && paginatedData.length === 0 && (
          <div className="py-12 px-4 text-center">
            {emptyState?.icon ? (
              <emptyState.icon className="h-9 w-9 text-[#64748B] mx-auto mb-2.5" />
            ) : (
              <Inbox className="h-9 w-9 text-[#64748B] mx-auto mb-2.5" />
            )}
            <p className="text-sm font-bold text-[#F8FAFC]">
              {emptyState?.title || (isRtl ? 'لا توجد بيانات مطابقة' : 'No matching records found')}
            </p>
            <p className="text-xs text-[#94A3B8] mt-1 max-w-sm mx-auto">
              {emptyState?.description ||
                (isRtl
                  ? 'لم يتم العثور على سجلات تطابق الفلاتر المحددة.'
                  : 'Try adjusting your search query or clearing filters.')}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="btn-secondary mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#7DD3FC] cursor-pointer"
              >
                <span>{isRtl ? 'إعادة ضبط كل الفلاتر' : 'Reset all filters'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {isPaginationEnabled && !isLoading && totalRows > 0 && (
        <DataTablePagination
          page={currentPage}
          pageSize={currentPageSize}
          total={totalRows}
          onChange={handlePageChange}
          pageSizeOptions={
            isPaginationObject && pagination.pageSizeOptions
              ? pagination.pageSizeOptions
              : [10, 25, 50, 100]
          }
        />
      )}
    </div>
  );
};
