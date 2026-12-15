import { useEffect, useState } from 'react';
import { BookOpenCheck, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PaginationControls } from '@/components/ui/pagination-controls';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/ui/state-views';
import { CourseCard } from '@/features/courses/CourseCard';
import {
  usePublishedCategories,
  usePublishedCourses,
} from '@/features/courses/courses.api';
import { localizeApiError } from '@/lib/errors';
import { usePageParam, usePageRecovery } from '@/lib/use-page-param';
import { cn } from '@/lib/utils';

export default function CatalogPage() {
  const { currentPage, setPage, searchParams, setSearchParams } = usePageParam();

  const urlSearch = searchParams.get('search') ?? '';
  const urlCategory = searchParams.get('category') ?? '';

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const normalized = searchInput.trim();
      if (normalized === urlSearch) {
        return;
      }
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (normalized) {
            next.set('search', normalized);
          } else {
            next.delete('search');
          }
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput, urlSearch, setSearchParams]);

  const categoriesQuery = usePublishedCategories();
  const coursesQuery = usePublishedCourses({
    search: urlSearch || undefined,
    category: urlCategory || undefined,
    page: currentPage,
    limit: 6,
  });
  usePageRecovery(currentPage, coursesQuery.data?.meta?.totalPages, setPage);

  const handleCategorySelect = (category: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (category) {
        next.set('category', category);
      } else {
        next.delete('category');
      }
      next.delete('page');
      return next;
    });
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(urlSearch || urlCategory);
  const categories = categoriesQuery.data ?? [];

  return (
    <section aria-labelledby="catalog-heading" className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 id="catalog-heading" className="text-2xl font-bold tracking-tight text-ink">
              Danh mục khóa học công nghệ PKS
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Tra cứu khóa học và số chỗ còn trống trong các chương trình Co-op IT, Tin học quốc tế MOS, Web chuẩn SEO và Mini-ERP.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm kiếm khóa học theo tên..."
              aria-label="Tìm kiếm khóa học theo tên"
              className="pl-9 pr-9"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div
          role="group"
          aria-label="Lọc theo danh mục khóa học"
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4"
        >
          <button
            type="button"
            onClick={() => handleCategorySelect('')}
            aria-pressed={urlCategory === ''}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150',
              urlCategory === ''
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-border bg-canvas text-ink-muted hover:border-border-strong hover:text-ink',
            )}
          >
            Tất cả danh mục
          </button>

          {categoriesQuery.isLoading ? (
            <LoadingSpinner label="Đang tải danh mục..." />
          ) : categoriesQuery.isError ? (
            <ErrorState
              title="Không thể tải bộ lọc danh mục"
              message={localizeApiError(categoriesQuery.error)}
              onRetry={() => void categoriesQuery.refetch()}
            />
          ) : null}

          {categories.map((category) => {
            const selected = urlCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleCategorySelect(category)}
                aria-pressed={selected}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150',
                  selected
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-border bg-canvas text-ink-muted hover:border-border-strong hover:text-ink',
                )}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {coursesQuery.isLoading ? (
        <div
          aria-label="Đang tải danh sách khóa học"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="space-y-4 rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex justify-between">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : coursesQuery.isError ? (
        <ErrorState
          title="Không thể tải danh sách khóa học"
          message={localizeApiError(coursesQuery.error)}
          onRetry={() => {
            void coursesQuery.refetch();
          }}
        />
      ) : !coursesQuery.data || coursesQuery.data.data.length === 0 ? (
        <EmptyState
          icon={<BookOpenCheck className="size-5" />}
          title="Không tìm thấy khóa học phù hợp"
          description={
            hasActiveFilters
              ? 'Không có khóa học công khai nào khớp với từ khóa hoặc danh mục bạn đã chọn.'
              : 'Hiện chưa có khóa học nào được công khai trên hệ thống.'
          }
          action={
            hasActiveFilters ? (
              <Button type="button" variant="outline" onClick={handleResetFilters}>
                Xóa bộ lọc tìm kiếm
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {coursesQuery.data.data.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>

          <PaginationControls
            meta={coursesQuery.data.meta}
            onPageChange={setPage}
            isFetching={coursesQuery.isFetching}
          />
        </>
      )}
    </section>
  );
}
