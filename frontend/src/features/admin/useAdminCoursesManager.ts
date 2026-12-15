import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { isHandledUnauthorizedError, localizeApiError } from '@/lib/errors';
import { usePageRecovery } from '@/lib/use-page-param';
import type { Course, CourseStatus } from '@/lib/types';
import { useAdminCategories, useAdminCourses, useUpdateCourse } from './admin.api';
import type { AdminStatusFilter } from './AdminCourseFilters';

export function useAdminCoursesManager() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<AdminStatusFilter>('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [rosterCourse, setRosterCourse] = useState<Course | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteTargetSnapshot, setDeleteTargetSnapshot] = useState<Course | null>(null);
  const [hideTargetId, setHideTargetId] = useState<string | null>(null);
  const [hideTargetSnapshot, setHideTargetSnapshot] = useState<Course | null>(null);

  useEffect(() => {
    if (searchInput.trim() === debouncedSearch) return;
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const categoriesQuery = useAdminCategories();

  useEffect(() => {
    if (
      selectedCategory &&
      categoriesQuery.isSuccess &&
      !categoriesQuery.data.includes(selectedCategory)
    ) {
      setSelectedCategory('');
      setPage(1);
    }
  }, [selectedCategory, categoriesQuery.isSuccess, categoriesQuery.data]);
  const coursesQuery = useAdminCourses({
    search: debouncedSearch || undefined,
    category: selectedCategory || undefined,
    status: selectedStatus || undefined,
    page,
    limit: 10,
  });

  usePageRecovery(page, coursesQuery.data?.meta?.totalPages, setPage);

  const updateMutation = useUpdateCourse();

  const handleStatusChange = (status: AdminStatusFilter) => {
    setSelectedStatus(status);
    setPage(1);
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedCategory('');
    setSelectedStatus('');
    setPage(1);
  };

  const handleOpenCreate = () => {
    setEditingCourse(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (course: Course) => {
    setEditingCourse(course);
    setFormOpen(true);
  };

  const applyCourseVisibility = async (course: Course, nextStatus: CourseStatus) => {
    if (updateMutation.isPending) return false;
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
      return true;
    } catch (error) {
      if (!isHandledUnauthorizedError(error)) {
        toast.error(localizeApiError(error));
      }
      return false;
    }
  };

  const handleToggleVisibility = async (course: Course) => {
    if (course.status === 'PUBLISHED') {
      setHideTargetId(course.id);
      setHideTargetSnapshot(course);
      return;
    }
    await applyCourseVisibility(course, 'PUBLISHED');
  };

  const handleCloseHide = () => {
    setHideTargetId(null);
    setHideTargetSnapshot(null);
  };

  const handleRequestDelete = (course: Course) => {
    setDeleteTargetId(course.id);
    setDeleteTargetSnapshot(course);
  };

  const handleCloseDelete = () => {
    setDeleteTargetId(null);
    setDeleteTargetSnapshot(null);
  };

  const deleteTarget = deleteTargetId
    ? (coursesQuery.data?.data.find((item) => item.id === deleteTargetId) ?? deleteTargetSnapshot)
    : null;

  const hideTarget = hideTargetId
    ? (coursesQuery.data?.data.find((item) => item.id === hideTargetId) ?? hideTargetSnapshot)
    : null;

  const handleConfirmHide = async () => {
    if (!hideTarget) return;
    const ok = await applyCourseVisibility(hideTarget, 'HIDDEN');
    if (ok) {
      handleCloseHide();
    }
  };

  return {
    searchInput,
    setSearchInput,
    selectedCategory,
    handleCategoryChange,
    selectedStatus,
    handleStatusChange,
    hasFilters: Boolean(debouncedSearch || selectedCategory || selectedStatus),
    handleResetFilters,
    page,
    setPage,
    categoriesQuery,
    categories: categoriesQuery.data ?? [],
    coursesQuery,
    formOpen,
    setFormOpen,
    editingCourse,
    handleOpenCreate,
    handleOpenEdit,
    rosterCourse,
    setRosterCourse,
    deleteTarget,
    handleRequestDelete,
    handleCloseDelete,
    hideTarget,
    handleCloseHide,
    handleConfirmHide,
    isHiding: Boolean(hideTarget && updateMutation.isPending),
    togglingId: updateMutation.isPending ? updateMutation.variables.id : null,
    handleToggleVisibility,
  };
}
