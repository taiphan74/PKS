import { ArrowRight, CheckCircle2, UserRound, Users, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatTuitionFee } from '@/lib/format';
import type { Course } from '@/lib/types';

export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition-colors duration-150 hover:border-brand-200">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="brand">{course.category}</Badge>
          {course.isFull ? (
            <Badge variant="danger">
              <XCircle className="size-3.5" aria-hidden="true" />
              Hết chỗ
            </Badge>
          ) : (
            <Badge variant="success">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              Còn chỗ
            </Badge>
          )}
        </div>

        <h2 className="mt-3 line-clamp-2 text-base font-semibold leading-snug text-ink">
          <Link
            to={`/courses/${course.id}`}
            className="hover:text-brand-600 focus-visible:underline"
          >
            {course.title}
          </Link>
        </h2>

        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
          <UserRound className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
          <span className="truncate">{course.instructorName}</span>
        </p>

        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">
          {course.shortDescription}
        </p>
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-subtle">
              Học phí
            </p>
            <p className="text-base font-bold text-brand-700 tabular-nums">
              {formatTuitionFee(course.tuitionFee)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase tracking-wide text-ink-subtle">
              Sĩ số
            </p>
            <p className="inline-flex items-center gap-1 text-sm font-semibold text-ink tabular-nums">
              <Users className="size-3.5 text-ink-subtle" aria-hidden="true" />
              {course.enrolledCount}/{course.capacity}
              <span className="text-xs font-normal text-ink-muted">
                ({course.availableSeats} trống)
              </span>
            </p>
          </div>
        </div>

        <Button asChild variant="outline" className="mt-4 w-full justify-between">
          <Link to={`/courses/${course.id}`}>
            <span>Xem chi tiết &amp; ghi danh</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
