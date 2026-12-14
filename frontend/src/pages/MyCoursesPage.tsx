import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  EyeOff,
  UserRound,
  XCircle,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PaginationControls } from '@/components/ui/pagination-controls';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/state-views';
import { useMyEnrollments } from '@/features/enrollments/enrollments.api';
import { localizeApiError } from '@/lib/errors';
import { formatTuitionFee } from '@/lib/format';

export default function MyCoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = Number(searchParams.get('page') ?? '1');
  const currentPage = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const myEnrollmentsQuery = useMyEnrollments(currentPage, 10);

  const handlePageChange = (nextPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage <= 1) {
        next.delete('page');
      } else {
        next.set('page', String(nextPage));
      }
      return next;
    });
  };

  return (
    <section aria-labelledby="my-courses-heading" className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h1 id="my-courses-heading" className="text-2xl font-bold tracking-tight text-ink">
          Khóa học của tôi
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          Danh sách các khóa học bạn đã ghi danh thành công, kèm ngày ghi danh theo múi giờ Việt Nam và trạng thái xác nhận.
        </p>
      </div>

      {myEnrollmentsQuery.isLoading ? (
        <div aria-label="Đang tải danh sách khóa học của tôi" className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-2xl border border-border bg-surface p-5"
            >
              <Skeleton className="h-5 w-32 rounded-full" />
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      ) : myEnrollmentsQuery.isError ? (
        <ErrorState
          title="Không thể tải danh sách khóa học của bạn"
          message={localizeApiError(myEnrollmentsQuery.error)}
          onRetry={() => {
            void myEnrollmentsQuery.refetch();
          }}
        />
      ) : !myEnrollmentsQuery.data || myEnrollmentsQuery.data.data.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-5" />}
          title="Bạn chưa ghi danh khóa học nào"
          description="Hãy khám phá danh mục khóa học công nghệ đang mở để đăng ký chương trình phù hợp."
          action={
            <Button asChild>
              <Link to="/">Khám phá khóa học</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {myEnrollmentsQuery.data.data.map((enrollment) => {
              const isHidden = enrollment.course.status === 'HIDDEN';

              return (
                <article
                  key={enrollment.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="brand">{enrollment.course.category}</Badge>
                      {enrollment.status === 'CONFIRMED' ? (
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
                      {isHidden ? (
                        <Badge variant="warning">
                          <EyeOff className="size-3.5" aria-hidden="true" />
                          Khóa học đã tạm ẩn
                        </Badge>
                      ) : null}
                    </div>

                    <h2 className="text-base font-semibold text-ink sm:text-lg">
                      {isHidden ? (
                        <span>{enrollment.course.title}</span>
                      ) : (
                        <Link
                          to={`/courses/${enrollment.courseId}`}
                          className="hover:text-brand-600 focus-visible:underline"
                        >
                          {enrollment.course.title}
                        </Link>
                      )}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRound className="size-3.5 text-ink-subtle" aria-hidden="true" />
                        {enrollment.course.instructorName}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <CalendarDays className="size-3.5 text-ink-subtle" aria-hidden="true" />
                        Ngày ghi danh:{' '}
                        <strong className="font-semibold text-ink">
                          {enrollment.enrolledDate}
                        </strong>
                      </span>
                      <span className="font-semibold text-brand-700 tabular-nums">
                        {formatTuitionFee(enrollment.course.tuitionFee)}
                      </span>
                    </div>
                  </div>

                  {!isHidden ? (
                    <Button asChild variant="outline" size="sm" className="shrink-0">
                      <Link to={`/courses/${enrollment.courseId}`}>
                        Chi tiết khóa học
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : null}
                </article>
              );
            })}
          </div>

          <PaginationControls
            meta={myEnrollmentsQuery.data.meta}
            onPageChange={handlePageChange}
            isFetching={myEnrollmentsQuery.isFetching}
          />
        </>
      )}
    </section>
  );
}
