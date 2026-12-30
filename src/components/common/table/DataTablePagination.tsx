import { memo, type FC } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useTranslation } from '../../../../app/context/useTranslation';
import LtrNumber from '../../ui/LtrNumber';

interface DataTablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number, pageSize: number) => void;
  pageSizeOptions?: number[];
}

export const DataTablePagination: FC<DataTablePaginationProps> = memo(
  ({ page, pageSize, total, onChange, pageSizeOptions = [10, 25, 50, 100] }) => {
    const { isRtl } = useTranslation();

    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const fromIndex = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const toIndex = Math.min(page * pageSize, total);

    const getPageNumbers = () => {
      const pages: (number | string)[] = [];
      if (totalPages <= 5) {
        for (let i = 1; i <= totalPages; i++) pages.push(i);
      } else if (page <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (page >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', page - 1, page, page + 1, '...', totalPages);
      }
      return pages;
    };

    const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
    const NextIcon = isRtl ? ChevronLeft : ChevronRight;
    const FirstIcon = isRtl ? ChevronsRight : ChevronsLeft;
    const LastIcon = isRtl ? ChevronsLeft : ChevronsRight;

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 px-1 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-[#94A3B8] order-2 sm:order-1">
          <span>
            {isRtl ? (
              <>
                عرض{' '}
                <LtrNumber variant="mono" className="text-[#F8FAFC] font-bold">
                  {fromIndex}
                </LtrNumber>{' '}
                إلى{' '}
                <LtrNumber variant="mono" className="text-[#F8FAFC] font-bold">
                  {toIndex}
                </LtrNumber>{' '}
                من إجمالي{' '}
                <LtrNumber variant="mono" className="text-[#F8FAFC] font-bold">
                  {total}
                </LtrNumber>{' '}
                عنصر
              </>
            ) : (
              <>
                Showing{' '}
                <LtrNumber variant="mono" className="text-[#F8FAFC] font-bold">
                  {fromIndex}
                </LtrNumber>{' '}
                to{' '}
                <LtrNumber variant="mono" className="text-[#F8FAFC] font-bold">
                  {toIndex}
                </LtrNumber>{' '}
                of{' '}
                <LtrNumber variant="mono" className="text-[#F8FAFC] font-bold">
                  {total}
                </LtrNumber>{' '}
                entries
              </>
            )}
          </span>

          <span className="text-[#64748B]">•</span>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-[#94A3B8]">
              {isRtl ? 'لكل صفحة:' : 'Per page:'}
            </span>
            <select
              value={pageSize}
              onChange={(e) => onChange(1, Number(e.target.value))}
              className="rounded-lg border border-[rgba(255,255,255,0.14)] bg-[#0B1226] px-2 py-1 text-xs num-mono font-bold text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8] cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1 order-1 sm:order-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onChange(1, pageSize)}
            className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            aria-label="First page"
          >
            <FirstIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onChange(page - 1, pageSize)}
            className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            aria-label="Previous page"
          >
            <PrevIcon className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-1 px-1">
            {getPageNumbers().map((pNum, idx) => {
              if (pNum === '...') {
                return (
                  <span key={`ellipsis-${idx}`} className="px-1.5 text-[#64748B]">
                    ...
                  </span>
                );
              }

              const isCurrent = pNum === page;
              return (
                <button
                  key={`page-${pNum}`}
                  type="button"
                  onClick={() => onChange(Number(pNum), pageSize)}
                  className={`h-8 w-8 rounded-lg text-xs num-mono font-bold flex items-center justify-center transition cursor-pointer ${
                    isCurrent
                      ? 'bg-gradient-to-r from-[#106BA3] to-[#188AC2] text-white border border-[#38BDF8]/45 shadow-[0_4px_12px_rgba(16,107,163,0.35)]'
                      : 'btn-secondary text-[#CBD5E1]'
                  }`}
                >
                  {pNum}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1, pageSize)}
            className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            aria-label="Next page"
          >
            <NextIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onChange(totalPages, pageSize)}
            className="btn-secondary h-8 w-8 rounded-lg flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            aria-label="Last page"
          >
            <LastIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }
);

DataTablePagination.displayName = 'DataTablePagination';
