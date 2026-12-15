import { useEffect, useState } from 'react';
import { CalendarDays, Mail, Users } from 'lucide-react';
import { EnrollmentStatusBadge } from '@/components/ui/course-badges';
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

const vietnamTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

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
              description="Khóa học này hiện chưa ghi nhận lượt ghi danh nào từ học viên."
            />
          ) : (
            <>
              <div className="space-y-3">
                {rosterQuery.data.data.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-2 rounded-xl border border-border bg-canvas p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">
                          {item.student.fullName}
                        </p>
                        <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-ink-muted">
                          <Mail className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                          <span className="truncate">{item.student.email}</span>
                        </p>
                      </div>
                      <EnrollmentStatusBadge status={item.status} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs text-ink-muted">
                      <span className="truncate font-medium text-ink">
                        {item.course.title}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CalendarDays className="size-3.5 text-ink-subtle" aria-hidden="true" />
                        <time dateTime={item.enrolledAt}>
                          {item.enrolledDate} {vietnamTime.format(new Date(item.enrolledAt))}
                        </time>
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
