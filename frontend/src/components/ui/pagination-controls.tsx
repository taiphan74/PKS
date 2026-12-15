import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '@/lib/types';
import { Button } from './button';

export function PaginationControls({
  meta,
  onPageChange,
  isFetching = false,
}: {
  meta: PaginationMeta;
  onPageChange: (nextPage: number) => void;
  isFetching?: boolean;
}) {
  if (meta.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Phân trang"
      className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3"
    >
      <p className="text-sm text-ink-muted tabular-nums">
        Trang <span className="font-semibold text-ink">{meta.page}</span> /{' '}
        <span className="font-semibold text-ink">{meta.totalPages}</span> (Tổng{' '}
        <span className="font-semibold text-ink">{meta.totalItems}</span> mục)
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!meta.hasPrevPage || isFetching}
          onClick={() => onPageChange(meta.page - 1)}
        >
          <ChevronLeft className="size-4" />
          Trang trước
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!meta.hasNextPage || isFetching}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Trang sau
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
