import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { useAuthStore } from '@/features/auth/auth.store';
import type { StudentEnrollment } from '@/lib/types';
import { jsonResponse, makeCourseDetail, resetAuthState, studentUser } from './test-utils';

const courseId = '01950000-0000-7000-8000-000000000106';

function makeEnrollmentCourse(overrides: Parameters<typeof makeCourseDetail>[0] = {}) {
  return makeCourseDetail({
    id: courseId,
    title: 'Phân tích Dữ liệu Kinh doanh với Excel Power Query',
    category: 'Tin học MOS',
    instructorName: 'ThS. Đặng Minh Tuấn',
    shortDescription: 'Làm sạch dữ liệu đa nguồn bằng Power Query.',
    description: 'Chi tiết chương trình Power Query và Power Pivot.',
    tuitionFee: 2400000,
    capacity: 15,
    enrolledCount: 14,
    availableSeats: 1,
    ...overrides,
  });
}

beforeEach(() => {
  resetAuthState();
});

describe('Student Enrollment Flow & My Courses', () => {
  it('redirects guest to /login with returnTo, returns to course detail after login, enrolls, and refreshes seat state', async () => {
    const user = userEvent.setup();
    let enrolled = false;
    let enrolledCount = 14;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);

      if (url.includes('/api/auth/login') && init?.method === 'POST') {
        return jsonResponse({
          success: true,
          data: { accessToken: 'student-token', user: studentUser },
        });
      }

      if (url.includes(`/api/courses/${courseId}`)) {
        return jsonResponse({
          success: true,
          data: makeEnrollmentCourse({
            enrolledCount,
            availableSeats: Math.max(0, 15 - enrolledCount),
            isFull: enrolledCount >= 15,
            availabilityStatus: enrolledCount >= 15 ? 'FULL' : 'AVAILABLE',
            isEnrolled: enrolled,
          }),
        });
      }

      if (url.includes('/api/enrollments') && init?.method === 'POST') {
        enrolled = true;
        enrolledCount = 15;
        return jsonResponse(
          {
            success: true,
            data: {
              id: '01950000-0000-7000-8000-000000000501',
              userId: studentUser.id,
              courseId,
              status: 'CONFIRMED',
              enrolledAt: '2026-12-15T00:45:00.000Z',
              enrolledDate: '2026-12-15',
              course: makeEnrollmentCourse({
                enrolledCount: 15,
                availableSeats: 0,
                isFull: true,
                availabilityStatus: 'FULL',
              }),
            },
          },
          201,
        );
      }

      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', `/courses/${courseId}`);
    render(<App />);

    const guestEnrollBtn = await screen.findByRole('button', {
      name: /Đăng nhập để ghi danh/i,
    });
    await user.click(guestEnrollBtn);

    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
      expect(window.location.search).toContain(encodeURIComponent(`/courses/${courseId}`));
    });

    await user.click(await screen.findByRole('button', { name: /Student Demo/i }));
    await user.click(screen.getByRole('button', { name: /^Đăng nhập$/i }));

    await waitFor(() => {
      expect(window.location.pathname).toBe(`/courses/${courseId}`);
    });

    const enrollBtn = await screen.findByRole('button', { name: /^Ghi danh khóa học$/i });
    await user.click(enrollBtn);

    const successToasts = await screen.findAllByText(/Ghi danh khóa học thành công/i);
    expect(successToasts.length).toBeGreaterThanOrEqual(1);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Bạn đã ghi danh khóa học này/i }),
      ).toBeDisabled();
    });
    expect(screen.getByText(/0 chỗ/i)).toBeInTheDocument();

    const inlineMyCoursesLink = screen
      .getAllByRole('link', { name: /^Khóa học của tôi$/i })
      .find((el) => el.closest('aside'));
    expect(inlineMyCoursesLink).toBeDefined();
    await user.click(inlineMyCoursesLink!);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/my-courses');
    });
  });

  it('handles 409 COURSE_FULL conflict with Toast and refreshes course availability from server', async () => {
    const user = userEvent.setup();
    localStorage.setItem('pks_portal_access_token', 'student-token');
    useAuthStore.setState({ token: 'student-token', user: studentUser, isHydrating: false });

    let serverFull = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);

      if (url.includes(`/api/courses/${courseId}`)) {
        return jsonResponse({
          success: true,
          data: makeEnrollmentCourse(
            serverFull
              ? {
                  enrolledCount: 15,
                  availableSeats: 0,
                  isFull: true,
                  availabilityStatus: 'FULL',
                }
              : {},
          ),
        });
      }

      if (url.includes('/api/enrollments') && init?.method === 'POST') {
        serverFull = true;
        return jsonResponse(
          {
            success: false,
            error: {
              code: 'COURSE_FULL',
              message: 'Course has reached maximum capacity',
              details: null,
            },
          },
          409,
        );
      }

      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', `/courses/${courseId}`);
    render(<App />);

    const enrollBtn = await screen.findByRole('button', { name: /^Ghi danh khóa học$/i });
    await user.click(enrollBtn);

    const conflictToasts = await screen.findAllByText(/Khóa học đã đủ sĩ số tối đa/i);
    expect(conflictToasts.length).toBeGreaterThanOrEqual(1);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Khóa học đã hết chỗ/i })).toBeDisabled();
    });
  });

  it('renders /my-courses with YYYY-MM-DD enrollment date and preserves hidden courses', async () => {
    localStorage.setItem('pks_portal_access_token', 'student-token');
    useAuthStore.setState({ token: 'student-token', user: studentUser, isHydrating: false });

    const enrollments: StudentEnrollment[] = [
      {
        id: '01950000-0000-7000-8000-000000000501',
        userId: studentUser.id,
        courseId: '01950000-0000-7000-8000-000000000108',
        status: 'CONFIRMED',
        enrolledAt: '2026-12-15T00:15:00.000Z',
        enrolledDate: '2026-12-15',
        course: makeEnrollmentCourse({
          id: '01950000-0000-7000-8000-000000000108',
          title: 'Tích hợp Kế toán & Quản trị Kho Mini-ERP (Nội bộ)',
          category: 'Mini-ERP',
          status: 'HIDDEN',
        }),
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/enrollments/my')) {
        return jsonResponse({
          success: true,
          data: enrollments,
          meta: {
            page: 1,
            limit: 10,
            totalItems: 1,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        });
      }
      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', '/my-courses');
    render(<App />);

    expect(
      await screen.findByText('Tích hợp Kế toán & Quản trị Kho Mini-ERP (Nội bộ)'),
    ).toBeInTheDocument();
    expect(screen.getByText('2026-12-15')).toBeInTheDocument();
    expect(screen.getByText(/Đã xác nhận/i)).toBeInTheDocument();
    expect(screen.getByText(/Khóa học đã tạm ẩn/i)).toBeInTheDocument();
  });

  it('isolates cached enrollments when students switch accounts', async () => {
    useAuthStore.getState().setSession('token-a', studentUser);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_, init) => {
      const first = new Headers(init?.headers).get('Authorization') === 'Bearer token-a';
      return jsonResponse({
        success: true,
        data: first ? [{
          id: 'enrollment-a', userId: studentUser.id, courseId,
          status: 'CONFIRMED', enrolledDate: '2026-12-15',
          course: makeEnrollmentCourse({ title: 'Khóa riêng của A' }),
        }] : [],
        meta: { page: 1, limit: 10, totalItems: first ? 1 : 0, totalPages: 1 },
      });
    });
    window.history.pushState({}, '', '/my-courses');
    render(<App />);
    await screen.findByText('Khóa riêng của A');

    act(() => {
      useAuthStore.getState().clearSession();
      useAuthStore.getState().setSession('token-b', { ...studentUser, id: 'student-b' });
    });

    expect(screen.queryByText('Khóa riêng của A')).not.toBeInTheDocument();
    expect(await screen.findByText('Bạn chưa ghi danh khóa học nào')).toBeInTheDocument();
  });
});
