import { useAuthStore } from '@/features/auth/auth.store';
import type { Course, CourseDetail, User } from '@/lib/types';

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const studentUser: User = {
  id: '01950000-0000-7000-8000-000000000002',
  fullName: 'Nguyễn Văn An',
  email: 'student@pkstech.com.vn',
  role: 'STUDENT',
  createdAt: '2026-12-14',
};

export const adminUser: User = {
  id: '01950000-0000-7000-8000-000000000001',
  fullName: 'Quản trị viên PKS',
  email: 'admin@pkstech.com.vn',
  role: 'ADMIN',
  createdAt: '2026-12-14',
};

export function makeCourse(overrides: Partial<Course> = {}): Course {
  return {
    id: '01950000-0000-7000-8000-000000000101',
    title: 'Lập trình Web Fullstack NestJS & React',
    category: 'Co-op IT',
    instructorName: 'ThS. Nguyễn Minh Khoa',
    shortDescription: 'Xây dựng hệ thống web doanh nghiệp hoàn chỉnh.',
    description: 'Nội dung chi tiết khóa học thực chiến từ REST API đến React.',
    tuitionFee: 4500000,
    capacity: 25,
    enrolledCount: 12,
    availableSeats: 13,
    isFull: false,
    availabilityStatus: 'AVAILABLE',
    status: 'PUBLISHED',
    createdAt: '2026-12-14',
    updatedAt: '2026-12-14',
    ...overrides,
  };
}

export function makeCourseDetail(overrides: Partial<CourseDetail> = {}): CourseDetail {
  return {
    ...makeCourse(),
    isEnrolled: false,
    ...overrides,
  };
}

export function resetAuthState() {
  localStorage.clear();
  useAuthStore.setState({ token: null, user: null, isHydrating: false });
}
