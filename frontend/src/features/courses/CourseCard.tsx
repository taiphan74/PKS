import { ArrowRight, BookOpen, CodeXml, Database, Globe, Sheet, UserRound, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { CourseAvailabilityBadge } from '@/components/ui/course-badges';
import { formatTuitionFee } from '@/lib/format';
import type { Course } from '@/lib/types';

function categoryStyle(category: string) {
  switch (category) {
    case 'Co-op IT': return { Icon: CodeXml, color: 'bg-brand-100' };
    case 'Tin học MOS': return { Icon: Sheet, color: 'bg-mint' };
    case 'Web & SEO': return { Icon: Globe, color: 'bg-peach' };
    case 'Mini-ERP': return { Icon: Database, color: 'bg-sky-soft' };
    default: return { Icon: BookOpen, color: 'bg-surface-subtle' };
  }
}

export function CourseCard({ course }: { course: Course }) {
  const { Icon, color } = categoryStyle(course.category);

  return (
    <article className="group flex min-w-0 flex-col justify-between rounded-panel bg-surface p-5 shadow-panel motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:-translate-y-1">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3 text-sm font-semibold text-ink-muted">
            <span className={`grid size-12 shrink-0 -rotate-6 place-items-center rounded-control text-ink shadow-action motion-safe:transition-transform motion-safe:group-hover:rotate-0 ${color}`}>
              <Icon aria-hidden="true" className="size-6" />
            </span>
            <span className="[overflow-wrap:anywhere]">{course.category}</span>
          </div>
          <CourseAvailabilityBadge isFull={course.isFull} />
        </div>

        <h2 className="mt-5 line-clamp-2 text-xl font-bold leading-snug text-ink">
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
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
              Học phí
            </p>
            <p className="text-base font-bold text-brand-700 tabular-nums">
              {formatTuitionFee(course.tuitionFee)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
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

        <meter
          aria-label={`Sĩ số ${course.title}`}
          min={0}
          max={Math.max(1, course.capacity)}
          value={course.enrolledCount}
          className={`seat-meter mt-3 block h-1.5 w-full ${course.isFull ? "text-rose-600" : "text-brand-600"}`}
        />
        <Button asChild variant="secondary" className="mt-4 w-full justify-between">
          <Link to={`/courses/${course.id}`}>
            <span>Xem chi tiết &amp; ghi danh</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
