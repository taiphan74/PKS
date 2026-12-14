import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { coursesKeys } from '@/features/courses/courses.api';
import { apiRequest } from '@/lib/api';
import type {
  PaginatedEnvelope,
  StudentEnrollment,
  SuccessEnvelope,
} from '@/lib/types';

export const enrollmentsKeys = {
  all: ['enrollments'] as const,
  myList: (page: number, limit: number) => ['enrollments', 'my', page, limit] as const,
};

export function useMyEnrollments(page = 1, limit = 10) {
  return useQuery({
    queryKey: enrollmentsKeys.myList(page, limit),
    queryFn: () =>
      apiRequest<PaginatedEnvelope<StudentEnrollment>>('/enrollments/my', {
        query: { page, limit },
        auth: true,
      }),
  });
}

export function useEnrollCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      const res = await apiRequest<SuccessEnvelope<StudentEnrollment>>('/enrollments', {
        method: 'POST',
        body: { courseId },
        auth: true,
      });
      return res.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: coursesKeys.all }),
        queryClient.invalidateQueries({ queryKey: enrollmentsKeys.all }),
      ]);
    },
    onError: async () => {
      await queryClient.invalidateQueries({ queryKey: coursesKeys.all });
    },
  });
}
