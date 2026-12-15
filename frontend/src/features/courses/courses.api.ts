import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';
import type { Course, CourseDetail, PaginatedEnvelope, SuccessEnvelope } from '@/lib/types';

export interface PublishedCoursesFilters {
  search?: string;
  category?: string;
  page?: number;
  limit?: number;
}

export const coursesKeys = {
  all: ['courses'] as const,
  publishedList: (filters: PublishedCoursesFilters) =>
    ['courses', 'published', filters] as const,
  categories: () => ['courses', 'categories'] as const,
  detail: (id: string, userId?: string | null) =>
    ['courses', 'detail', id, userId ?? 'guest'] as const,
};

export function usePublishedCourses(filters: PublishedCoursesFilters) {
  return useQuery({
    queryKey: coursesKeys.publishedList(filters),
    queryFn: ({ signal }) =>
      apiRequest<PaginatedEnvelope<Course>>('/courses', {
        query: {
          search: filters.search,
          category: filters.category,
          page: filters.page ?? 1,
          limit: filters.limit ?? 6,
        },
        auth: false,
        signal,
      }),
  });
}

export function usePublishedCategories() {
  return useQuery({
    queryKey: coursesKeys.categories(),
    queryFn: async ({ signal }) => {
      const res = await apiRequest<SuccessEnvelope<string[]>>('/courses/categories', {
        auth: false,
        signal,
      });
      return res.data;
    },
  });
}

export function usePublishedCourseDetail(
  courseId: string | undefined,
  userId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: coursesKeys.detail(courseId ?? '', userId),
    enabled: Boolean(courseId) && enabled,
    queryFn: async ({ signal }) => {
      const res = await apiRequest<SuccessEnvelope<CourseDetail>>(`/courses/${courseId}`, {
        auth: true,
        signal,
      });
      return res.data;
    },
  });
}
