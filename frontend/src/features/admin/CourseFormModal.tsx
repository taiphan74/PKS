import { useEffect, useMemo, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ErrorState, LoadingSpinner } from '@/components/ui/state-views';
import { Textarea } from '@/components/ui/textarea';
import {
  ApiClientError,
  applyValidationErrors,
  isHandledUnauthorizedError,
  localizeApiError,
} from '@/lib/errors';
import type { Course } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useAdminCourseDetail, useCreateCourse, useUpdateCourse } from './admin.api';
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
  const detailQuery = useAdminCourseDetail(open && course ? course.id : null);
  const activeCourse = detailQuery.data;
  const isEditing = Boolean(course);
  const minCapacity = activeCourse ? Math.max(1, activeCourse.enrolledCount) : 1;

  const schema = useMemo(() => buildCourseFormSchema(minCapacity), [minCapacity]);

  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors, isDirty },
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

  const initializedKeyRef = useRef<string | null>(null);
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  useEffect(() => {
    if (!open) {
      initializedKeyRef.current = null;
      return;
    }

    const sessionKey = course ? `edit:${course.id}` : 'create';
    const isNewSession = initializedKeyRef.current !== sessionKey;
    initializedKeyRef.current = sessionKey;

    if (!isNewSession && isDirtyRef.current) {
      return;
    }

    if (activeCourse) {
      reset({
        title: activeCourse.title,
        category: activeCourse.category,
        instructorName: activeCourse.instructorName,
        shortDescription: activeCourse.shortDescription,
        description: activeCourse.description,
        tuitionFee: activeCourse.tuitionFee,
        capacity: activeCourse.capacity,
        status: activeCourse.status,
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
  }, [open, course, activeCourse, reset]);

  const suggestedCategories = useMemo(() => {
    const merged = new Set<string>([...DEFAULT_CATEGORIES, ...availableCategories]);
    return Array.from(merged);
  }, [availableCategories]);

  const selectedCategory = watch('category');

  const onSubmit = async (values: CourseFormValues) => {
    if (isPending || (isEditing && !activeCourse)) return;
    try {
      if (activeCourse) {
        await updateMutation.mutateAsync({
          id: activeCourse.id,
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
      if (!isHandledUnauthorizedError(error)) {
        toast.error(localized);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!isPending) onOpenChange(next); }}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa khóa học' : 'Thêm khóa học mới'}
          </DialogTitle>
          <DialogDescription>
            {isEditing && activeCourse
              ? `Cập nhật thông tin khóa học. Hiện có ${activeCourse.enrolledCount} học viên đã ghi danh.`
              : isEditing ? 'Thông tin chi tiết khóa học' : 'Nhập đầy đủ thông tin khóa học, học phí và sĩ số tối đa.'}
          </DialogDescription>
        </DialogHeader>

        {isEditing && detailQuery.isError ? (
          <div className="p-6">
            <ErrorState
              title="Không thể tải thông tin khóa học"
              message={localizeApiError(detailQuery.error)}
              onRetry={() => void detailQuery.refetch()}
            />
          </div>
        ) : isEditing && (!activeCourse || (detailQuery.isFetching && !isPending && !isDirty)) ? (
          <div className="p-6">
            <LoadingSpinner label="Đang tải thông tin khóa học..." />
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-3.5 overflow-y-auto px-6 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-course-title">Tên khóa học</Label>
              <Input
                id="admin-course-title"
                placeholder="Ví dụ: Lập trình Web Fullstack với NestJS & React"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'admin-course-title-error' : undefined}
                disabled={isPending}
                {...register('title')}
              />
              {errors.title ? (
                <p id="admin-course-title-error" className="text-xs font-medium text-rose-600">
                  {errors.title.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="admin-course-category">Danh mục</Label>
                <Input
                  id="admin-course-category"
                  placeholder="Chọn hoặc nhập danh mục mới"
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={errors.category ? 'admin-course-category-error' : undefined}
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
                  <p id="admin-course-category-error" className="text-xs font-medium text-rose-600">
                    {errors.category.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-course-instructor">Giảng viên</Label>
                <Input
                  id="admin-course-instructor"
                  placeholder="ThS. Nguyễn Minh Khoa"
                  aria-invalid={Boolean(errors.instructorName)}
                  aria-describedby={
                    errors.instructorName ? 'admin-course-instructor-error' : undefined
                  }
                  disabled={isPending}
                  {...register('instructorName')}
                />
                {errors.instructorName ? (
                  <p
                    id="admin-course-instructor-error"
                    className="text-xs font-medium text-rose-600"
                  >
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
                aria-describedby={
                  errors.shortDescription ? 'admin-course-short-desc-error' : undefined
                }
                disabled={isPending}
                {...register('shortDescription')}
              />
              {errors.shortDescription ? (
                <p
                  id="admin-course-short-desc-error"
                  className="text-xs font-medium text-rose-600"
                >
                  {errors.shortDescription.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-course-description">Mô tả chi tiết</Label>
              <Textarea
                id="admin-course-description"
                rows={3}
                placeholder="Nội dung giáo trình, đối tượng tham gia và kỹ năng đạt được"
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? 'admin-course-description-error' : undefined
                }
                disabled={isPending}
                {...register('description')}
              />
              {errors.description ? (
                <p
                  id="admin-course-description-error"
                  className="text-xs font-medium text-rose-600"
                >
                  {errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="space-y-1.5 sm:col-span-4">
                <Label htmlFor="admin-course-tuition">Học phí (VNĐ)</Label>
                <Input
                  id="admin-course-tuition"
                  type="number"
                  min={0}
                  step={1000}
                  aria-invalid={Boolean(errors.tuitionFee)}
                  aria-describedby={errors.tuitionFee ? 'admin-course-tuition-error' : undefined}
                  disabled={isPending}
                  {...register('tuitionFee', { valueAsNumber: true })}
                />
                {errors.tuitionFee ? (
                  <p id="admin-course-tuition-error" className="text-xs font-medium text-rose-600">
                    {errors.tuitionFee.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="admin-course-capacity">Sĩ số tối đa</Label>
                <Input
                  id="admin-course-capacity"
                  type="number"
                  min={minCapacity}
                  aria-invalid={Boolean(errors.capacity)}
                  aria-describedby={errors.capacity ? 'admin-course-capacity-error' : undefined}
                  disabled={isPending}
                  {...register('capacity', { valueAsNumber: true })}
                />
                {errors.capacity ? (
                  <p id="admin-course-capacity-error" className="text-xs font-medium text-rose-600">
                    {errors.capacity.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-5">
                <Label htmlFor="admin-course-status">Trạng thái hiển thị</Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isPending}
                    >
                      <SelectTrigger
                        id="admin-course-status"
                        aria-invalid={Boolean(errors.status)}
                        aria-describedby={errors.status ? 'admin-course-status-error' : undefined}
                      >
                        <SelectValue placeholder="Chọn trạng thái" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PUBLISHED">Công khai (PUBLISHED)</SelectItem>
                        <SelectItem value="HIDDEN">Tạm ẩn (HIDDEN)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.status ? (
                  <p id="admin-course-status-error" className="text-xs font-medium text-rose-600">
                    {errors.status.message}
                  </p>
                ) : null}
              </div>
            </div>
            </div>

            <DialogFooter className="shrink-0 border-t border-border bg-surface px-6 py-3.5">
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
        )}
      </DialogContent>
    </Dialog>
  );
}
