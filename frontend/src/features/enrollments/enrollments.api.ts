import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/auth.store';
import { coursesKeys } from '@/features/courses/courses.api';
import { apiRequest } from '@/lib/api';
import type {
  PaginatedEnvelope,
  StudentEnrollment,
  SuccessEnvelope,
} from '@/lib/types';

export const enrollmentsKeys = {
  all: ['enrollments'] as const,
  myList: (userId: string | undefined, page: number, limit: number) =>
    ['enrollments', 'my', userId, page, limit] as const,
};

export function useMyEnrollments(page = 1, limit = 10) {
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    queryKey: enrollmentsKeys.myList(userId, page, limit),
    enabled: Boolean(userId),
    queryFn: ({ signal }) =>
      apiRequest<PaginatedEnvelope<StudentEnrollment>>('/enrollments/my', {
        query: { page, limit },
        auth: true,
        signal,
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
