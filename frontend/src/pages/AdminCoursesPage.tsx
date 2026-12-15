import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PaginationControls } from '@/components/ui/pagination-controls';
import { ErrorState, LoadingSpinner } from '@/components/ui/state-views';
import { localizeApiError } from '@/lib/errors';
import { AdminCourseFilters } from '@/features/admin/AdminCourseFilters';
import { AdminCourseList } from '@/features/admin/AdminCourseList';
import { CourseFormModal } from '@/features/admin/CourseFormModal';
import { CourseRosterDrawer } from '@/features/admin/CourseRosterDrawer';
import { DeleteOrHideCourseDialog } from '@/features/admin/DeleteOrHideCourseDialog';
import { useAdminCoursesManager } from '@/features/admin/useAdminCoursesManager';

export default function AdminCoursesPage() {
  const manager = useAdminCoursesManager();

  return (
    <section aria-labelledby="admin-courses-heading" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-panel bg-brand-100 p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h1 id="admin-courses-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Quản trị danh mục khóa học
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Thêm mới, cập nhật nội dung, cấu hình sĩ số tối đa, ẩn hoặc công khai khóa học và theo dõi danh sách học viên ghi danh.
          </p>
        </div>

        <Button type="button" onClick={manager.handleOpenCreate} className="shrink-0">
          <Plus className="size-4" />
          Thêm khóa học
        </Button>
      </div>

      <AdminCourseFilters
        searchInput={manager.searchInput}
        onSearchChange={manager.setSearchInput}
        selectedStatus={manager.selectedStatus}
        onStatusChange={manager.handleStatusChange}
        selectedCategory={manager.selectedCategory}
        onCategoryChange={manager.handleCategoryChange}
        categories={manager.categories}
      />

      {manager.categoriesQuery.isLoading ? (
        <LoadingSpinner label="Đang tải danh mục..." />
      ) : manager.categoriesQuery.isError ? (
        <ErrorState
          title="Không thể tải bộ lọc danh mục"
          message={localizeApiError(manager.categoriesQuery.error)}
          onRetry={() => void manager.categoriesQuery.refetch()}
        />
      ) : null}

      <AdminCourseList
        courses={manager.coursesQuery.data?.data}
        isLoading={manager.coursesQuery.isLoading}
        isError={manager.coursesQuery.isError}
        error={manager.coursesQuery.error}
        hasFilters={manager.hasFilters}
        togglingId={manager.togglingId}
        onRetry={() => {
          void manager.coursesQuery.refetch();
        }}
        onResetFilters={manager.handleResetFilters}
        onCreate={manager.handleOpenCreate}
        onOpenRoster={manager.setRosterCourse}
        onEdit={manager.handleOpenEdit}
        onToggleVisibility={(course) => {
          void manager.handleToggleVisibility(course);
        }}
        onRequestDelete={manager.handleRequestDelete}
      />

      {manager.coursesQuery.data && manager.coursesQuery.data.data.length > 0 ? (
        <PaginationControls
          meta={manager.coursesQuery.data.meta}
          onPageChange={manager.setPage}
          isFetching={manager.coursesQuery.isFetching}
        />
      ) : null}

      <CourseFormModal
        open={manager.formOpen}
        onOpenChange={manager.setFormOpen}
        course={manager.editingCourse}
        availableCategories={manager.categories}
      />

      <CourseRosterDrawer
        course={manager.rosterCourse}
        onClose={() => manager.setRosterCourse(null)}
      />

      <ConfirmDialog
        open={Boolean(manager.hideTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !manager.isHiding) {
            manager.handleCloseHide();
          }
        }}
        title="Xác nhận tạm ẩn khóa học"
        description={`Bạn có chắc chắn muốn chuyển khóa học "${manager.hideTarget?.title ?? ''}" sang trạng thái Ẩn? Khóa học sẽ ngừng hiển thị trên danh mục công khai và ngừng tiếp nhận ghi danh mới (bạn có thể bật lại bằng nút Công khai bất cứ lúc nào).`}
        confirmLabel="Tạm ẩn khóa học"
        variant="default"
        isPending={manager.isHiding}
        onConfirm={() => {
          void manager.handleConfirmHide();
        }}
      />

      <DeleteOrHideCourseDialog
        course={manager.deleteTarget}
        onClose={manager.handleCloseDelete}
      />
    </section>
  );
}
