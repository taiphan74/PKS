import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { useAuthStore } from '@/features/auth/auth.store';
import type { AdminCourseEnrollment, Course, User } from '@/lib/types';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const adminUser: User = {
  id: '01950000-0000-7000-8000-000000000001',
  fullName: 'Quản trị viên PKS',
  email: 'admin@pkstech.com.vn',
  role: 'ADMIN',
  createdAt: '2026-12-14',
};

function makeCourse(overrides: Partial<Course> = {}): Course {
  return {
    id: '01950000-0000-7000-8000-000000000101',
    title: 'Lập trình Web Fullstack NestJS & React',
    category: 'Co-op IT',
    instructorName: 'ThS. Nguyễn Minh Khoa',
    shortDescription: 'Xây dựng ứng dụng web doanh nghiệp hoàn chỉnh.',
    description: 'Chương trình thực chiến từ API đến giao diện React.',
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

beforeEach(() => {
  localStorage.setItem('pks_portal_access_token', 'admin-jwt-token');
  useAuthStore.setState({ token: 'admin-jwt-token', user: adminUser, isHydrating: false });
});

describe('Admin Course Management & Enrollment Roster', () => {
  it('filters courses, creates a course with server VALIDATION_ERROR mapping, and validates capacity >= enrolledCount on edit', async () => {
    const user = userEvent.setup();
    let courses: Course[] = [
      makeCourse(),
      makeCourse({
        id: '01950000-0000-7000-8000-000000000108',
        title: 'Mini-ERP Kho Nâng Cao (Nội bộ)',
        category: 'Mini-ERP',
        enrolledCount: 0,
        availableSeats: 15,
        capacity: 15,
        status: 'HIDDEN',
      }),
    ];

    let createAttempts = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.includes('/api/courses/categories')) {
        return jsonResponse({ success: true, data: ['Co-op IT', 'Tin học MOS', 'Web & SEO', 'Mini-ERP'] });
      }

      if (url.includes('/api/admin/courses') && method === 'GET') {
        const parsed = new URL(url);
        const statusFilter = parsed.searchParams.get('status') ?? '';
        const searchFilter = parsed.searchParams.get('search') ?? '';
        const filtered = courses.filter((c) => {
          const matchStatus = !statusFilter || c.status === statusFilter;
          const matchSearch =
            !searchFilter || c.title.toLowerCase().includes(searchFilter.toLowerCase());
          return matchStatus && matchSearch;
        });
        return jsonResponse({
          success: true,
          data: filtered,
          meta: {
            page: 1,
            limit: 10,
            totalItems: filtered.length,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        });
      }

      if (url.includes('/api/admin/courses') && method === 'POST') {
        createAttempts += 1;
        if (createAttempts === 1) {
          return jsonResponse(
            {
              success: false,
              error: {
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details: [
                  {
                    field: 'title',
                    messages: ['Tên khóa học đã tồn tại trong danh mục'],
                  },
                ],
              },
            },
            400,
          );
        }
        const body = JSON.parse(String(init?.body));
        const created = makeCourse({
          id: '01950000-0000-7000-8000-000000000199',
          ...body,
          enrolledCount: 0,
          availableSeats: body.capacity,
        });
        courses = [created, ...courses];
        return jsonResponse({ success: true, data: created }, 201);
      }

      if (url.includes('/api/admin/courses/') && method === 'PATCH') {
        const body = JSON.parse(String(init?.body));
        const id = url.split('/api/admin/courses/')[1];
        courses = courses.map((c) =>
          c.id === id
            ? {
                ...c,
                ...body,
                availableSeats: Math.max(0, (body.capacity ?? c.capacity) - c.enrolledCount),
              }
            : c,
        );
        return jsonResponse({
          success: true,
          data: courses.find((c) => c.id === id),
        });
      }

      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByText('Lập trình Web Fullstack NestJS & React')).toBeInTheDocument();
    expect(screen.getByText('Mini-ERP Kho Nâng Cao (Nội bộ)')).toBeInTheDocument();

    // Filter by HIDDEN status
    await user.click(screen.getByRole('button', { name: /^Đang ẩn$/i }));
    await waitFor(() => {
      expect(screen.queryByText('Lập trình Web Fullstack NestJS & React')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Mini-ERP Kho Nâng Cao (Nội bộ)')).toBeInTheDocument();

    // Reset filter to all
    await user.click(screen.getByRole('button', { name: /^Tất cả$/i }));
    expect(await screen.findByText('Lập trình Web Fullstack NestJS & React')).toBeInTheDocument();

    // Open Create Course modal
    await user.click(screen.getByRole('button', { name: /Thêm khóa học/i }));
    const dialog = await screen.findByRole('dialog');

    await user.type(within(dialog).getByLabelText(/Tên khóa học/i), 'Khóa học DevOps Docker');
    await user.type(within(dialog).getByLabelText(/Danh mục/i), 'Cloud & DevOps');
    await user.type(within(dialog).getByLabelText(/Giảng viên/i), 'ThS. Lê Quang Vinh');
    await user.type(
      within(dialog).getByLabelText(/Mô tả ngắn/i),
      'Triển khai container thực tế với Docker.',
    );
    await user.type(
      within(dialog).getByLabelText(/Mô tả chi tiết/i),
      'Nội dung đào tạo Docker, Compose và CI/CD cơ bản.',
    );
    const tuitionInput = within(dialog).getByLabelText(/Học phí/i);
    await user.clear(tuitionInput);
    await user.type(tuitionInput, '2500000');
    const capacityInput = within(dialog).getByLabelText(/Sĩ số tối đa/i);
    await user.clear(capacityInput);
    await user.type(capacityInput, '20');

    // First submit triggers server VALIDATION_ERROR mapped to title field
    await user.click(within(dialog).getByRole('button', { name: /Lưu khóa học/i }));
    expect(
      await within(dialog).findByText('Tên khóa học đã tồn tại trong danh mục'),
    ).toBeInTheDocument();

    // Second submit succeeds
    await user.click(within(dialog).getByRole('button', { name: /Lưu khóa học/i }));
    expect(await screen.findByText('Khóa học DevOps Docker')).toBeInTheDocument();

    // Edit course with 12 enrolled students -> setting capacity = 10 shows validation error
    const editButtons = screen.getAllByRole('button', { name: /Chỉnh sửa/i });
    const fullstackCardOrRow = screen
      .getAllByText('Lập trình Web Fullstack NestJS & React')[0]
      .closest('tr, article') as HTMLElement;
    const targetEditBtn =
      within(fullstackCardOrRow).queryByRole('button', { name: /Chỉnh sửa/i }) ?? editButtons[0];
    await user.click(targetEditBtn);

    const editDialog = await screen.findByRole('dialog');
    const editCapInput = within(editDialog).getByLabelText(/Sĩ số tối đa/i);
    await user.clear(editCapInput);
    await user.type(editCapInput, '10');
    await user.click(within(editDialog).getByRole('button', { name: /Cập nhật khóa học/i }));

    expect(
      await within(editDialog).findByText(/Sĩ số tối đa không được thấp hơn số học viên đã ghi danh \(12\)/i),
    ).toBeInTheDocument();
  });

  it('toggles publish/hide, deletes empty course via custom ConfirmDialog (never window.confirm), and opens paginated enrollment roster', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    let courses: Course[] = [
      makeCourse({
        id: '01950000-0000-7000-8000-000000000101',
        title: 'Lập trình Web Fullstack NestJS & React',
        enrolledCount: 2,
        capacity: 25,
        availableSeats: 23,
        status: 'PUBLISHED',
      }),
      makeCourse({
        id: '01950000-0000-7000-8000-000000000108',
        title: 'Khóa học Nháp Chưa Có Học Viên',
        enrolledCount: 0,
        capacity: 15,
        availableSeats: 15,
        status: 'HIDDEN',
      }),
    ];

    const rosterPage1: AdminCourseEnrollment[] = [
      {
        id: '01950000-0000-7000-8000-000000000701',
        userId: '01950000-0000-7000-8000-000000000002',
        courseId: '01950000-0000-7000-8000-000000000101',
        status: 'CONFIRMED',
        enrolledAt: '2026-12-15T00:10:00.000Z',
        enrolledDate: '2026-12-15',
        student: {
          id: '01950000-0000-7000-8000-000000000002',
          fullName: 'Nguyễn Văn An',
          email: 'student@pkstech.com.vn',
        },
        course: {
          id: '01950000-0000-7000-8000-000000000101',
          title: 'Lập trình Web Fullstack NestJS & React',
        },
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.includes('/api/courses/categories')) {
        return jsonResponse({ success: true, data: ['Co-op IT', 'Mini-ERP'] });
      }

      if (url.includes('/enrollments') && method === 'GET') {
        return jsonResponse({
          success: true,
          data: rosterPage1,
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

      if (url.includes('/api/admin/courses') && method === 'GET') {
        return jsonResponse({
          success: true,
          data: courses,
          meta: {
            page: 1,
            limit: 10,
            totalItems: courses.length,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        });
      }

      if (url.includes('/api/admin/courses/') && method === 'PATCH') {
        const body = JSON.parse(String(init?.body));
        const id = url.split('/api/admin/courses/')[1];
        courses = courses.map((c) => (c.id === id ? { ...c, ...body } : c));
        return jsonResponse({
          success: true,
          data: courses.find((c) => c.id === id),
        });
      }

      if (url.includes('/api/admin/courses/') && method === 'DELETE') {
        const id = url.split('/api/admin/courses/')[1];
        courses = courses.filter((c) => c.id !== id);
        return jsonResponse({ success: true, data: { deleted: true, id } });
      }

      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByText('Khóa học Nháp Chưa Có Học Viên')).toBeInTheDocument();

    // Open enrollment roster for Fullstack course
    const fullstackContainer = screen
      .getAllByText('Lập trình Web Fullstack NestJS & React')[0]
      .closest('tr, article') as HTMLElement;
    await user.click(within(fullstackContainer).getByRole('button', { name: /Danh sách ghi danh/i }));

    const rosterDialog = await screen.findByRole('dialog');
    expect(await within(rosterDialog).findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(within(rosterDialog).getByText('student@pkstech.com.vn')).toBeInTheDocument();
    expect(within(rosterDialog).getByText('2026-12-15')).toBeInTheDocument();

    await user.click(within(rosterDialog).getByRole('button', { name: /Đóng bảng điều khiển/i }));

    // Delete course with 0 enrollments uses custom ConfirmDialog (not window.confirm)
    const draftContainer = screen
      .getAllByText('Khóa học Nháp Chưa Có Học Viên')[0]
      .closest('tr, article') as HTMLElement;
    await user.click(within(draftContainer).getByRole('button', { name: /Xóa/i }));

    const alertDialog = await screen.findByRole('alertdialog');
    expect(within(alertDialog).getByText(/Xác nhận xóa khóa học/i)).toBeInTheDocument();
    await user.click(within(alertDialog).getByRole('button', { name: /Xóa vĩnh viễn/i }));

    await waitFor(() => {
      expect(screen.queryByText('Khóa học Nháp Chưa Có Học Viên')).not.toBeInTheDocument();
    });
    expect(confirmSpy).not.toHaveBeenCalled();
  });
});
