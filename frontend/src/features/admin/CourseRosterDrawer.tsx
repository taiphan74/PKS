import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Mail, Users, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PaginationControls } from '@/components/ui/pagination-controls';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/ui/state-views';
import { localizeApiError } from '@/lib/errors';
import type { Course } from '@/lib/types';
import { useAdminCourseEnrollments } from './admin.api';

export function CourseRosterDrawer({
  course,
  onClose,
}: {
  course: Course | null;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [course?.id]);

  const rosterQuery = useAdminCourseEnrollments(course?.id ?? null, page, 10);

  return (
    <Sheet
      open={Boolean(course)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <SheetContent side="right" className="max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Danh sách học viên ghi danh</SheetTitle>
          <SheetDescription>
            {course
              ? `${course.title} · Sĩ số ${course.enrolledCount}/${course.capacity} học viên`
              : 'Thông tin danh sách học viên theo khóa học'}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 flex-1">
          {rosterQuery.isLoading ? (
            <LoadingSpinner label="Đang tải danh sách học viên ghi danh..." />
          ) : rosterQuery.isError ? (
            <ErrorState
              title="Không thể tải danh sách ghi danh"
              message={localizeApiError(rosterQuery.error)}
              onRetry={() => {
                void rosterQuery.refetch();
              }}
            />
          ) : !rosterQuery.data || rosterQuery.data.data.length === 0 ? (
            <EmptyState
              icon={<Users className="size-5" />}
              title="Chưa có học viên ghi danh"
              description="Khóa học này hiện chưa ghi nhận lượt đăng ký nào từ học viên."
            />
          ) : (
            <>
              <div className="space-y-3">
                {rosterQuery.data.data.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-canvas p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {item.student.fullName}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink-muted">
                          <Mail className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                          <span>{item.student.email}</span>
                        </p>
                      </div>
                      {item.status === 'CONFIRMED' ? (
                        <Badge variant="success">
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          Đã xác nhận
                        </Badge>
                      ) : (
                        <Badge variant="danger">
                          <XCircle className="size-3.5" aria-hidden="true" />
                          Đã hủy
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs text-ink-muted">
                      <span className="truncate font-medium text-ink">
                        {item.course.title}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CalendarDays className="size-3.5 text-ink-subtle" aria-hidden="true" />
                        {item.enrolledDate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <PaginationControls
                meta={rosterQuery.data.meta}
                onPageChange={setPage}
                isFetching={rosterQuery.isFetching}
              />
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
