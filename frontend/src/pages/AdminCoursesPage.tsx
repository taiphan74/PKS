import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { PaginationControls } from '@/components/ui/pagination-controls';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/state-views';
import {
  useAdminCourses,
  useDeleteCourse,
  useUpdateCourse,
} from '@/features/admin/admin.api';
import { CourseFormModal } from '@/features/admin/CourseFormModal';
import { CourseRosterDrawer } from '@/features/admin/CourseRosterDrawer';
import { usePublishedCategories } from '@/features/courses/courses.api';
import { localizeApiError } from '@/lib/errors';
import { formatTuitionFee } from '@/lib/format';
import type { Course, CourseStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

type StatusFilter = '' | CourseStatus;

export default function AdminCoursesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [rosterCourse, setRosterCourse] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const categoriesQuery = usePublishedCategories();
  const coursesQuery = useAdminCourses({
    search: debouncedSearch || undefined,
    category: selectedCategory || undefined,
    status: selectedStatus || undefined,
    page,
    limit: 10,
  });

  const updateMutation = useUpdateCourse();
  const deleteMutation = useDeleteCourse();

  const handleOpenCreate = () => {
    setEditingCourse(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (course: Course) => {
    setEditingCourse(course);
    setFormOpen(true);
  };

  const handleToggleVisibility = async (course: Course) => {
    const nextStatus: CourseStatus = course.status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED';
    setTogglingId(course.id);
    try {
      await updateMutation.mutateAsync({
        id: course.id,
        payload: { status: nextStatus },
      });
      toast.success(
        nextStatus === 'HIDDEN'
          ? `Đã tạm ẩn khóa học "${course.title}".`
          : `Đã công khai khóa học "${course.title}".`,
      );
    } catch (error) {
      toast.error(localizeApiError(error));
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDeleteOrHide = async () => {
    if (!deleteTarget) {
      return;
    }

    if (deleteTarget.enrolledCount > 0) {
      try {
        await updateMutation.mutateAsync({
          id: deleteTarget.id,
          payload: { status: 'HIDDEN' },
        });
        toast.success(`Đã chuyển khóa học "${deleteTarget.title}" sang trạng thái Ẩn.`);
        setDeleteTarget(null);
      } catch (error) {
        toast.error(localizeApiError(error));
      }
      return;
    }

    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success(`Đã xóa khóa học "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(localizeApiError(error));
    }
  };

  const hasFilters = Boolean(debouncedSearch || selectedCategory || selectedStatus);
  const categories = categoriesQuery.data ?? [];

  return (
    <section aria-labelledby="admin-courses-heading" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h1 id="admin-courses-heading" className="text-2xl font-bold tracking-tight text-ink">
            Quản trị danh mục khóa học
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Thêm mới, cập nhật nội dung, cấu hình sĩ số tối đa, ẩn/hiện khóa học và theo dõi danh sách học viên ghi danh.
          </p>
        </div>

        <Button type="button" onClick={handleOpenCreate} className="shrink-0">
          <Plus className="size-4" />
          Thêm khóa học
        </Button>
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm kiếm khóa học quản trị..."
              aria-label="Tìm kiếm khóa học quản trị"
              className="pl-9 pr-9"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Xóa từ khóa"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Lọc theo trạng thái hiển thị" className="flex flex-wrap gap-1.5">
              {(
                [
                  { value: '', label: 'Tất cả' },
                  { value: 'PUBLISHED', label: 'Đang mở' },
                  { value: 'HIDDEN', label: 'Đang ẩn' },
                ] as const
              ).map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={selectedStatus === option.value}
                  onClick={() => {
                    setSelectedStatus(option.value);
                    setPage(1);
                  }}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    selectedStatus === option.value
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-border bg-canvas text-ink-muted hover:border-border-strong hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {categories.length > 0 ? (
              <select
                aria-label="Lọc theo danh mục"
                value={selectedCategory}
                onChange={(event) => {
                  setSelectedCategory(event.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-ink focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20"
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        </div>
      </div>

      {coursesQuery.isLoading ? (
        <div aria-label="Đang tải danh sách khóa học quản trị" className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="rounded-2xl border border-border bg-surface p-5 space-y-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      ) : coursesQuery.isError ? (
        <ErrorState
          title="Không thể tải danh sách quản trị khóa học"
          message={localizeApiError(coursesQuery.error)}
          onRetry={() => {
            void coursesQuery.refetch();
          }}
        />
      ) : !coursesQuery.data || coursesQuery.data.data.length === 0 ? (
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
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
                  setSelectedCategory('');
                  setSelectedStatus('');
                  setPage(1);
                }}
              >
                Đặt lại bộ lọc
              </Button>
            ) : (
              <Button type="button" onClick={handleOpenCreate}>
                <Plus className="size-4" />
                Thêm khóa học
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="hidden border-b border-border bg-canvas px-5 py-3 text-xs font-semibold uppercase tracking-wide text-ink-subtle lg:grid lg:grid-cols-12 lg:gap-4">
              <div className="col-span-4">Khóa học &amp; giảng viên</div>
              <div className="col-span-2">Danh mục</div>
              <div className="col-span-2">Học phí / Sĩ số</div>
              <div className="col-span-2">Trạng thái</div>
              <div className="col-span-2 text-right">Thao tác</div>
            </div>

            <div className="divide-y divide-border">
              {coursesQuery.data.data.map((course) => {
                const isToggling = togglingId === course.id;

                return (
                  <article
                    key={course.id}
                    className="flex flex-col gap-4 p-5 lg:grid lg:grid-cols-12 lg:items-center lg:gap-4 lg:py-4"
                  >
                    <div className="min-w-0 lg:col-span-4">
                      <h2 className="text-sm font-semibold leading-snug text-ink">
                        {course.title}
                      </h2>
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
                      {course.status === 'PUBLISHED' ? (
                        <Badge variant="success">
                          <Eye className="size-3.5" aria-hidden="true" />
                          Công khai
                        </Badge>
                      ) : (
                        <Badge variant="warning">
                          <EyeOff className="size-3.5" aria-hidden="true" />
                          Đang ẩn
                        </Badge>
                      )}
                      {course.isFull ? (
                        <Badge variant="danger">
                          <XCircle className="size-3.5" aria-hidden="true" />
                          Hết chỗ
                        </Badge>
                      ) : (
                        <Badge variant="neutral">
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          Còn chỗ
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 lg:col-span-2 lg:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRosterCourse(course)}
                      >
                        <Users className="size-3.5" />
                        Danh sách ghi danh
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEdit(course)}
                      >
                        <Pencil className="size-3.5" />
                        Chỉnh sửa
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isToggling}
                        onClick={() => {
                          void handleToggleVisibility(course);
                        }}
                      >
                        {course.status === 'PUBLISHED' ? (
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
                        onClick={() => setDeleteTarget(course)}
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

          <PaginationControls
            meta={coursesQuery.data.meta}
            onPageChange={setPage}
            isFetching={coursesQuery.isFetching}
          />
        </>
      )}

      <CourseFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        course={editingCourse}
        availableCategories={categories}
      />

      <CourseRosterDrawer
        course={rosterCourse}
        onClose={() => setRosterCourse(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDeleteTarget(null);
          }
        }}
        title={
          deleteTarget && deleteTarget.enrolledCount > 0
            ? 'Không thể xóa khóa học đã có học viên'
            : 'Xác nhận xóa khóa học'
        }
        description={
          deleteTarget && deleteTarget.enrolledCount > 0
            ? `Khóa học "${deleteTarget.title}" hiện có ${deleteTarget.enrolledCount} học viên ghi danh nên không thể xóa vĩnh viễn. Bạn có muốn chuyển khóa học sang trạng thái Ẩn để ngừng tiếp nhận ghi danh mới không?`
            : `Bạn có chắc chắn muốn xóa vĩnh viễn khóa học "${deleteTarget?.title ?? ''}"? Hành động này không thể hoàn tác.`
        }
        confirmLabel={
          deleteTarget && deleteTarget.enrolledCount > 0
            ? 'Chuyển sang trạng thái Ẩn'
            : 'Xóa vĩnh viễn'
        }
        variant={
          deleteTarget && deleteTarget.enrolledCount > 0 ? 'default' : 'destructive'
        }
        isPending={deleteMutation.isPending || updateMutation.isPending}
        onConfirm={() => {
          void handleConfirmDeleteOrHide();
        }}
      />
    </section>
  );
}
