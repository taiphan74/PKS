import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiClientError, applyValidationErrors, localizeApiError } from '@/lib/errors';
import type { Course } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useCreateCourse, useUpdateCourse } from './admin.api';
import { buildCourseFormSchema, type CourseFormValues } from './admin.schemas';

const DEFAULT_CATEGORIES = ['Co-op IT', 'Tin học MOS', 'Web & SEO', 'Mini-ERP'];

const FORM_FIELDS = [
  'title',
  'category',
  'instructorName',
  'shortDescription',
  'description',
  'tuitionFee',
  'capacity',
  'status',
] as const;

export function CourseFormModal({
  open,
  onOpenChange,
  course,
  availableCategories,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: Course | null;
  availableCategories: string[];
}) {
  const isEditing = Boolean(course);
  const minCapacity = course ? Math.max(1, course.enrolledCount) : 1;

  const schema = useMemo(() => buildCourseFormSchema(minCapacity), [minCapacity]);

  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      category: '',
      instructorName: '',
      shortDescription: '',
      description: '',
      tuitionFee: 0,
      capacity: 20,
      status: 'PUBLISHED',
    },
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    if (course) {
      reset({
        title: course.title,
        category: course.category,
        instructorName: course.instructorName,
        shortDescription: course.shortDescription,
        description: course.description,
        tuitionFee: course.tuitionFee,
        capacity: course.capacity,
        status: course.status,
      });
    } else {
      reset({
        title: '',
        category: '',
        instructorName: '',
        shortDescription: '',
        description: '',
        tuitionFee: 0,
        capacity: 20,
        status: 'PUBLISHED',
      });
    }
  }, [open, course, reset]);

  const suggestedCategories = useMemo(() => {
    const merged = new Set<string>([...DEFAULT_CATEGORIES, ...availableCategories]);
    return Array.from(merged);
  }, [availableCategories]);

  const selectedCategory = watch('category');

  const onSubmit = async (values: CourseFormValues) => {
    try {
      if (course) {
        await updateMutation.mutateAsync({
          id: course.id,
          payload: values,
        });
        toast.success('Đã cập nhật thông tin khóa học.');
      } else {
        await createMutation.mutateAsync(values);
        toast.success('Đã tạo khóa học mới thành công.');
      }
      onOpenChange(false);
    } catch (error) {
      const localized = localizeApiError(error);
      if (error instanceof ApiClientError && error.code === 'CAPACITY_BELOW_ENROLLED') {
        setError('capacity', { type: 'server', message: localized });
      }
      applyValidationErrors(error, setError, FORM_FIELDS);
      toast.error(localized);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa khóa học' : 'Thêm khóa học mới'}
          </DialogTitle>
          <DialogDescription>
            {isEditing && course
              ? `Cập nhật thông tin khóa học. Hiện có ${course.enrolledCount} học viên đã ghi danh.`
              : 'Nhập đầy đủ thông tin chương trình đào tạo, học phí và sĩ số tối đa.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-course-title">Tên khóa học</Label>
            <Input
              id="admin-course-title"
              placeholder="Ví dụ: Lập trình Web Fullstack với NestJS & React"
              aria-invalid={Boolean(errors.title)}
              disabled={isPending}
              {...register('title')}
            />
            {errors.title ? (
              <p className="text-xs font-medium text-rose-600">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="admin-course-category">Danh mục</Label>
              <Input
                id="admin-course-category"
                placeholder="Chọn hoặc nhập danh mục mới"
                aria-invalid={Boolean(errors.category)}
                disabled={isPending}
                {...register('category')}
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {suggestedCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      setValue('category', cat, { shouldValidate: true, shouldDirty: true })
                    }
                    className={cn(
                      'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                      selectedCategory === cat
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-border bg-canvas text-ink-muted hover:border-border-strong hover:text-ink',
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              {errors.category ? (
                <p className="text-xs font-medium text-rose-600">{errors.category.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-course-instructor">Giảng viên</Label>
              <Input
                id="admin-course-instructor"
                placeholder="ThS. Nguyễn Minh Khoa"
                aria-invalid={Boolean(errors.instructorName)}
                disabled={isPending}
                {...register('instructorName')}
              />
              {errors.instructorName ? (
                <p className="text-xs font-medium text-rose-600">
                  {errors.instructorName.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-course-short-desc">Mô tả ngắn</Label>
            <Textarea
              id="admin-course-short-desc"
              rows={2}
              placeholder="Tóm tắt mục tiêu và đầu ra của khóa học (tối đa 500 ký tự)"
              aria-invalid={Boolean(errors.shortDescription)}
              disabled={isPending}
              {...register('shortDescription')}
            />
            {errors.shortDescription ? (
              <p className="text-xs font-medium text-rose-600">
                {errors.shortDescription.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-course-description">Mô tả chi tiết</Label>
            <Textarea
              id="admin-course-description"
              rows={4}
              placeholder="Nội dung giáo trình, đối tượng tham gia và kỹ năng đạt được"
              aria-invalid={Boolean(errors.description)}
              disabled={isPending}
              {...register('description')}
            />
            {errors.description ? (
              <p className="text-xs font-medium text-rose-600">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-course-tuition">Học phí (VNĐ)</Label>
              <Input
                id="admin-course-tuition"
                type="number"
                min={0}
                step={1000}
                aria-invalid={Boolean(errors.tuitionFee)}
                disabled={isPending}
                {...register('tuitionFee')}
              />
              {errors.tuitionFee ? (
                <p className="text-xs font-medium text-rose-600">{errors.tuitionFee.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-course-capacity">Sĩ số tối đa</Label>
              <Input
                id="admin-course-capacity"
                type="number"
                min={minCapacity}
                aria-invalid={Boolean(errors.capacity)}
                disabled={isPending}
                {...register('capacity')}
              />
              {errors.capacity ? (
                <p className="text-xs font-medium text-rose-600">{errors.capacity.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-course-status">Trạng thái hiển thị</Label>
              <select
                id="admin-course-status"
                disabled={isPending}
                className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                {...register('status')}
              >
                <option value="PUBLISHED">Công khai (PUBLISHED)</option>
                <option value="HIDDEN">Tạm ẩn (HIDDEN)</option>
              </select>
              {errors.status ? (
                <p className="text-xs font-medium text-rose-600">{errors.status.message}</p>
              ) : null}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? 'Đang lưu...'
                : isEditing
                  ? 'Cập nhật khóa học'
                  : 'Lưu khóa học'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
