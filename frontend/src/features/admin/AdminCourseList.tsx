import { Eye, EyeOff, FolderKanban, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CourseAvailabilityBadge,
  CoursePublishStatusBadge,
} from '@/components/ui/course-badges';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/state-views';
import { localizeApiError } from '@/lib/errors';
import { formatTuitionFee } from '@/lib/format';
import type { Course } from '@/lib/types';

export function AdminCourseList({
  courses,
  isLoading,
  isError,
  error,
  hasFilters,
  togglingId,
  onRetry,
  onResetFilters,
  onCreate,
  onOpenRoster,
  onEdit,
  onToggleVisibility,
  onRequestDelete,
}: {
  courses: Course[] | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  hasFilters: boolean;
  togglingId: string | null;
  onRetry: () => void;
  onResetFilters: () => void;
  onCreate: () => void;
  onOpenRoster: (course: Course) => void;
  onEdit: (course: Course) => void;
  onToggleVisibility: (course: Course) => void;
  onRequestDelete: (course: Course) => void;
}) {
  if (isLoading) {
    return (
      <div aria-label="Đang tải danh sách khóa học quản trị" className="space-y-3">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="space-y-3 rounded-2xl border border-border bg-surface p-5">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách quản trị khóa học"
        message={localizeApiError(error)}
        onRetry={onRetry}
      />
    );
  }

  if (!courses || courses.length === 0) {
    return (
      <EmptyState
        icon={<FolderKanban className="size-5" />}
        title="Chưa có khóa học nào phù hợp"
        description={
          hasFilters
            ? 'Không có khóa học nào khớp với bộ lọc hiện tại.'
            : 'Hãy tạo khóa học đầu tiên để bắt đầu tiếp nhận học viên ghi danh.'
        }
        action={
          hasFilters ? (
            <Button type="button" variant="outline" onClick={onResetFilters}>
              Đặt lại bộ lọc
            </Button>
          ) : (
            <Button type="button" onClick={onCreate}>
              <Plus className="size-4" />
              Thêm khóa học
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="hidden border-b border-border bg-canvas px-5 py-3 text-xs font-semibold uppercase tracking-wide text-ink-subtle lg:grid lg:grid-cols-12 lg:gap-4">
        <div className="col-span-4">Khóa học &amp; giảng viên</div>
        <div className="col-span-2">Danh mục</div>
        <div className="col-span-2">Học phí / Sĩ số</div>
        <div className="col-span-2">Trạng thái</div>
        <div className="col-span-2 text-right">Thao tác</div>
      </div>

      <div className="divide-y divide-border">
        {courses.map((course) => {
          const isToggling = togglingId === course.id;

          return (
            <article
              key={course.id}
              className="flex flex-col gap-4 p-5 lg:grid lg:grid-cols-12 lg:items-center lg:gap-4 lg:py-4"
            >
              <div className="min-w-0 lg:col-span-4">
                <h2 className="text-sm font-semibold leading-snug text-ink">{course.title}</h2>
                <p className="mt-1 text-xs text-ink-muted">{course.instructorName}</p>
              </div>

              <div className="lg:col-span-2">
                <Badge variant="brand">{course.category}</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums lg:col-span-2 lg:flex-col lg:items-start">
                <span className="font-semibold text-brand-700">
                  {formatTuitionFee(course.tuitionFee)}
                </span>
                <span className="text-ink-muted">
                  Sĩ số:{' '}
                  <strong className="font-semibold text-ink">
                    {course.enrolledCount}/{course.capacity}
                  </strong>{' '}
                  ({course.availableSeats} trống)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 lg:col-span-2">
                <CoursePublishStatusBadge status={course.status} />
                <CourseAvailabilityBadge isFull={course.isFull} availableVariant="neutral" />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 lg:col-span-2 lg:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenRoster(course)}
                >
                  <Users className="size-3.5" />
                  Danh sách ghi danh
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isToggling}
                  onClick={() => onEdit(course)}
                >
                  <Pencil className="size-3.5" />
                  Chỉnh sửa
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={togglingId !== null}
                  aria-busy={isToggling}
                  onClick={() => onToggleVisibility(course)}
                >
                  {isToggling ? 'Đang cập nhật...' : course.status === 'PUBLISHED' ? (
                    <>
                      <EyeOff className="size-3.5" />
                      Ẩn
                    </>
                  ) : (
                    <>
                      <Eye className="size-3.5" />
                      Công khai
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  disabled={isToggling}
                  onClick={() => onRequestDelete(course)}
                >
                  <Trash2 className="size-3.5" />
                  Xóa
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
