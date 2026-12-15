import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { coursesKeys } from '@/features/courses/courses.api';
import { apiRequest } from '@/lib/api';
import type {
  AdminCourseEnrollment,
  Course,
  CourseStatus,
  PaginatedEnvelope,
  SuccessEnvelope,
} from '@/lib/types';

export interface AdminCoursesFilters {
  search?: string;
  category?: string;
  status?: CourseStatus;
  page?: number;
  limit?: number;
}

export interface UpsertCoursePayload {
  title: string;
  category: string;
  instructorName: string;
  shortDescription: string;
  description: string;
  tuitionFee: number;
  capacity: number;
  status: CourseStatus;
}

export const adminKeys = {
  all: ['admin'] as const,
  courses: (filters: AdminCoursesFilters) => ['admin', 'courses', filters] as const,
  categories: () => ['admin', 'courses', 'categories'] as const,
  detail: (id: string) => ['admin', 'courses', 'detail', id] as const,
  enrollments: (courseId: string, page: number, limit: number) =>
    ['admin', 'courses', courseId, 'enrollments', page, limit] as const,
};

function invalidateCourseQueries(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: adminKeys.all }),
    queryClient.invalidateQueries({ queryKey: coursesKeys.all }),
  ]);
}

export function useAdminCourses(filters: AdminCoursesFilters) {
  return useQuery({
    queryKey: adminKeys.courses(filters),
    queryFn: ({ signal }) =>
      apiRequest<PaginatedEnvelope<Course>>('/admin/courses', {
        query: {
          search: filters.search,
          category: filters.category,
          status: filters.status,
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
        },
        auth: true,
        signal,
      }),
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: adminKeys.categories(),
    queryFn: async ({ signal }) => {
      const res = await apiRequest<SuccessEnvelope<string[]>>('/admin/courses/categories', {
        auth: true,
        signal,
      });
      return res.data;
    },
  });
}

export function useAdminCourseDetail(courseId: string | null) {
  return useQuery({
    queryKey: adminKeys.detail(courseId ?? ''),
    staleTime: 0,
    enabled: Boolean(courseId),
    queryFn: async ({ signal }) => {
      const res = await apiRequest<SuccessEnvelope<Course>>(`/admin/courses/${courseId}`, {
        auth: true,
        signal,
      });
      if (!res?.data || res.data.id !== courseId) {
        throw new Error('Thông tin khóa học trả về không hợp lệ.');
      }
      return res.data;
    },
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpsertCoursePayload) => {
      const res = await apiRequest<SuccessEnvelope<Course>>('/admin/courses', {
        method: 'POST',
        body: payload,
        auth: true,
      });
      return res.data;
    },
    onSuccess: () => invalidateCourseQueries(queryClient),
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<UpsertCoursePayload>;
    }) => {
      const res = await apiRequest<SuccessEnvelope<Course>>(`/admin/courses/${id}`, {
        method: 'PATCH',
        body: payload,
        auth: true,
      });
      return res.data;
    },
    onSuccess: () => invalidateCourseQueries(queryClient),
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest<SuccessEnvelope<{ deleted: true; id: string }>>(
        `/admin/courses/${id}`,
        {
          method: 'DELETE',
          auth: true,
        },
      );
      return res.data;
    },
    onSettled: () => invalidateCourseQueries(queryClient),
  });
}

export function useAdminCourseEnrollments(
  courseId: string | null,
  page = 1,
  limit = 10,
) {
  return useQuery({
    queryKey: adminKeys.enrollments(courseId ?? '', page, limit),
    enabled: Boolean(courseId),
    queryFn: ({ signal }) =>
      apiRequest<PaginatedEnvelope<AdminCourseEnrollment>>(
        `/admin/courses/${courseId}/enrollments`,
        {
          query: { page, limit },
          auth: true,
          signal,
        },
      ),
  });
}
