import {
  ArrowLeft,
  CalendarDays,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CourseAvailabilityBadge } from '@/components/ui/course-badges';
import { ErrorState, LoadingSpinner } from '@/components/ui/state-views';
import { useAuthStore } from '@/features/auth/auth.store';
import { usePublishedCourseDetail } from '@/features/courses/courses.api';
import { useEnrollCourse } from '@/features/enrollments/enrollments.api';
import {
  ApiClientError,
  isHandledUnauthorizedError,
  localizeApiError,
} from '@/lib/errors';
import { formatTuitionFee } from '@/lib/format';
import NotFoundPage from './NotFoundPage';

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const isHydrating = useAuthStore((state) => state.isHydrating);

  const detailQuery = usePublishedCourseDetail(id, user?.id, !isHydrating);
  const enrollMutation = useEnrollCourse();

  if (isHydrating || detailQuery.isLoading) {
    return <LoadingSpinner label="Đang tải thông tin chi tiết khóa học..." />;
  }

  if (detailQuery.isError) {
    if (
      detailQuery.error instanceof ApiClientError &&
      (detailQuery.error.status === 404 ||
        detailQuery.error.code === 'COURSE_NOT_FOUND' ||
        (detailQuery.error.status === 400 && detailQuery.error.code === 'VALIDATION_ERROR'))
    ) {
      return (
        <NotFoundPage
          title="Không tìm thấy khóa học"
          description="Khóa học không tồn tại hoặc đã được quản trị viên tạm ẩn khỏi danh mục công khai."
        />
      );
    }

    return (
      <ErrorState
        title="Không thể tải chi tiết khóa học"
        message={localizeApiError(detailQuery.error)}
        onRetry={() => {
          void detailQuery.refetch();
        }}
      />
    );
  }

  const course = detailQuery.data;
  if (!course) {
    return <NotFoundPage />;
  }

  const handleGuestEnrollRedirect = () => {
    navigate(`/login?returnTo=${encodeURIComponent(`/courses/${course.id}`)}`);
  };

  const handleEnroll = async () => {
    if (enrollMutation.isPending || course.isEnrolled || course.isFull) {
      return;
    }

    try {
      await enrollMutation.mutateAsync(course.id);
      toast.success('Ghi danh khóa học thành công!');
    } catch (error) {
      if (!isHandledUnauthorizedError(error)) {
        toast.error(localizeApiError(error));
      }
    }
  };

  const isEnrollDisabled =
    enrollMutation.isPending || course.isEnrolled || course.isFull;

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/">
            <ArrowLeft className="size-4" />
            Quay lại danh sách khóa học
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <article className="space-y-6 min-w-0 rounded-panel bg-surface p-5 shadow-panel sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="brand">{course.category}</Badge>
            <CourseAvailabilityBadge isFull={course.isFull} />
            {course.isEnrolled ? (
              <Badge variant="brand">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Bạn đã ghi danh
              </Badge>
            ) : null}
          </div>

          <div>
            <h1 className="text-2xl font-bold leading-snug tracking-tight text-ink sm:text-3xl">
              {course.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              {course.shortDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-2xl bg-brand-50 p-4 sm:grid-cols-2">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center shrink-0 rounded-control bg-surface text-brand-700">
                <UserRound className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-ink-subtle">Giảng viên phụ trách</p>
                <p className="text-sm font-semibold text-ink">{course.instructorName}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center shrink-0 rounded-control bg-surface text-brand-700">
                <CalendarDays className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-ink-subtle">Cập nhật khóa học</p>
                <p className="text-sm font-semibold text-ink tabular-nums">{course.updatedAt}</p>
              </div>
            </div>
          </div>

          <section
            aria-labelledby="syllabus-heading"
            className="space-y-3 border-t border-border pt-6"
          >
            <h2 id="syllabus-heading" className="text-lg font-semibold text-ink">
              Nội dung &amp; mô tả chi tiết khóa học
            </h2>
            <p className="whitespace-pre-line [overflow-wrap:anywhere] text-base leading-7 text-ink-muted">
              {course.description}
            </p>
          </section>
        </article>

        <aside className="h-fit space-y-5 min-w-0 rounded-panel bg-surface p-5 shadow-panel sm:p-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
              Học phí trọn khóa
            </p>
            <p className="mt-1 text-2xl font-bold text-brand-700 tabular-nums">
              {formatTuitionFee(course.tuitionFee)}
            </p>
          </div>

          <dl className="space-y-3 border-y border-border py-4 text-sm tabular-nums">
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Sĩ số tối đa</dt>
              <dd className="font-semibold text-ink">{course.capacity} học viên</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Đã ghi danh</dt>
              <dd className="font-semibold text-ink">{course.enrolledCount} học viên</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Số chỗ còn trống</dt>
              <dd className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Users className="size-4 text-ink-subtle" aria-hidden="true" />
                {course.availableSeats} chỗ
              </dd>
            </div>
          </dl>

          {!user ? (
            <div className="space-y-3">
              <Button
                type="button"
                size="lg"
                className="h-auto min-h-12 w-full whitespace-normal"
                onClick={handleGuestEnrollRedirect}
              >
                Đăng nhập để ghi danh
              </Button>
              <p className="text-xs leading-relaxed text-ink-subtle">
                Bạn sẽ được chuyển về lại trang khóa học này ngay sau khi đăng nhập thành công.
              </p>
            </div>
          ) : user.role === 'ADMIN' ? (
            <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/70 p-4">
              <p className="text-xs leading-relaxed text-brand-900">
                Bạn đang xem ở chế độ <strong>Quản trị viên</strong> (chỉ xem). Quản trị viên không sử dụng chức năng ghi danh học viên.
              </p>
              <Button asChild variant="outline" className="h-auto min-h-12 w-full whitespace-normal">
                <Link to="/admin">
                  <LayoutDashboard className="size-4" />
                  Mở trang quản trị khóa học
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <Button
                type="button"
                size="lg"
                className="h-auto min-h-12 w-full whitespace-normal"
                disabled={isEnrollDisabled}
                onClick={() => {
                  void handleEnroll();
                }}
              >
                {enrollMutation.isPending
                  ? 'Đang xử lý ghi danh...'
                  : course.isEnrolled
                    ? 'Bạn đã ghi danh khóa học này'
                    : course.isFull
                      ? 'Khóa học đã hết chỗ'
                      : 'Ghi danh khóa học'}
              </Button>
              {course.isEnrolled ? (
                <p className="text-xs leading-relaxed text-ink-muted">
                  Xem lịch sử ghi danh tại mục{' '}
                  <Link
                    to="/my-courses"
                    className="inline-block whitespace-nowrap font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800"
                  >
                    Khóa học của tôi
                  </Link>
                  .
                </p>
              ) : null}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
