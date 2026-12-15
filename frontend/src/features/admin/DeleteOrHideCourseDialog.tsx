import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  ApiClientError,
  isHandledUnauthorizedError,
  localizeApiError,
} from '@/lib/errors';
import type { Course } from '@/lib/types';
import { useDeleteCourse, useUpdateCourse } from './admin.api';

export function DeleteOrHideCourseDialog({
  course,
  onClose,
}: {
  course: Course | null;
  onClose: () => void;
}) {
  const [forceHideMode, setForceHideMode] = useState(false);
  const deleteMutation = useDeleteCourse();
  const updateMutation = useUpdateCourse();

  useEffect(() => {
    setForceHideMode(false);
  }, [course?.id]);

  const shouldGuideHide = Boolean(course && (course.enrolledCount > 0 || forceHideMode));
  const isPending = deleteMutation.isPending || updateMutation.isPending;

  const handleConfirm = async () => {
    if (!course || isPending) {
      return;
    }

    if (shouldGuideHide) {
      try {
        await updateMutation.mutateAsync({
          id: course.id,
          payload: { status: 'HIDDEN' },
        });
        toast.success(`Đã chuyển khóa học "${course.title}" sang trạng thái Ẩn.`);
        onClose();
      } catch (error) {
        if (!isHandledUnauthorizedError(error)) {
          toast.error(localizeApiError(error));
        }
      }
      return;
    }

    try {
      await deleteMutation.mutateAsync(course.id);
      toast.success(`Đã xóa khóa học "${course.title}".`);
      onClose();
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.status === 409 && error.code === 'COURSE_HAS_ENROLLMENTS'
      ) {
        setForceHideMode(true);
      }
      if (!isHandledUnauthorizedError(error)) {
        toast.error(localizeApiError(error));
      }
    }
  };

  return (
    <ConfirmDialog
      open={Boolean(course)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onClose();
        }
      }}
      title={
        shouldGuideHide
          ? 'Không thể xóa khóa học đã có học viên'
          : 'Xác nhận xóa khóa học'
      }
      description={
        shouldGuideHide && course
          ? course.enrolledCount > 0
            ? `Khóa học "${course.title}" hiện có ${course.enrolledCount} học viên ghi danh nên không thể xóa vĩnh viễn. Bạn có muốn chuyển khóa học sang trạng thái Ẩn để ngừng tiếp nhận ghi danh mới không?`
            : `Khóa học "${course.title}" đã phát sinh học viên ghi danh nên không thể xóa vĩnh viễn. Bạn có muốn chuyển khóa học sang trạng thái Ẩn để ngừng tiếp nhận ghi danh mới không?`
          : `Bạn có chắc chắn muốn xóa vĩnh viễn khóa học "${course?.title ?? ''}"? Hành động này không thể hoàn tác.`
      }
      confirmLabel={shouldGuideHide ? 'Chuyển sang trạng thái Ẩn' : 'Xóa vĩnh viễn'}
      variant={shouldGuideHide ? 'default' : 'destructive'}
      isPending={isPending}
      onConfirm={() => {
        void handleConfirm();
      }}
    />
  );
}
