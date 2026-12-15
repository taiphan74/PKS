import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { useAuthStore } from '@/features/auth/auth.store';
import type { AdminCourseEnrollment, Course } from '@/lib/types';
import { adminUser, jsonResponse, makeCourse } from './test-utils';

beforeEach(() => {
  localStorage.setItem('pks_portal_access_token', 'admin-jwt-token');
  useAuthStore.setState({ token: 'admin-jwt-token', user: adminUser, isHydrating: false });
});

describe('Admin Course Management & Enrollment Roster', () => {
  it('filters courses, creates a course with server VALIDATION_ERROR mapping, fetches detail on edit, and validates capacity >= enrolledCount', async () => {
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
    const fetchedDetailIds: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.includes('/api/admin/courses/categories')) {
        return jsonResponse({
          success: true,
          data: ['Co-op IT', 'Tin học MOS', 'Web & SEO', 'Mini-ERP'],
        });
      }

      const detailMatch = url.match(/\/api\/admin\/courses\/([^/?]+)$/);
      if (detailMatch && method === 'GET') {
        const id = detailMatch[1];
        fetchedDetailIds.push(id);
        return jsonResponse({
          success: true,
          data: courses.find((c) => c.id === id) ?? null,
        });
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

    await user.click(screen.getByRole('tab', { name: /^Đang ẩn$/i }));
    await waitFor(() => {
      expect(screen.queryByText('Lập trình Web Fullstack NestJS & React')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Mini-ERP Kho Nâng Cao (Nội bộ)')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /^Tất cả$/i }));
    expect(await screen.findByText('Lập trình Web Fullstack NestJS & React')).toBeInTheDocument();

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
    await user.click(within(dialog).getByRole('button', { name: /Lưu khóa học/i }));
    expect(
      await within(dialog).findByText(/Vui lòng nhập học phí là số nguyên không âm/i),
    ).toBeInTheDocument();
    await user.type(tuitionInput, '2147483648');
    await user.click(within(dialog).getByRole('button', { name: /Lưu khóa học/i }));
    expect(await within(dialog).findByText(/Học phí tối đa là/i)).toBeInTheDocument();
    await user.clear(tuitionInput);
    await user.type(tuitionInput, '2500000');
    const capacityInput = within(dialog).getByLabelText(/Sĩ số tối đa/i);
    await user.clear(capacityInput);
    await user.type(capacityInput, '20');

    await user.click(within(dialog).getByRole('button', { name: /Lưu khóa học/i }));
    expect(
      await within(dialog).findByText('Tên khóa học đã tồn tại trong danh mục'),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /Lưu khóa học/i }));
    expect(await screen.findByText('Khóa học DevOps Docker')).toBeInTheDocument();

    const fullstackCardOrRow = screen
      .getAllByText('Lập trình Web Fullstack NestJS & React')[0]
      .closest('tr, article') as HTMLElement;
    const targetEditBtn = within(fullstackCardOrRow).getByRole('button', { name: /Chỉnh sửa/i });
    await user.click(targetEditBtn);

    const editDialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(fetchedDetailIds).toContain('01950000-0000-7000-8000-000000000101');
    });

    const editCapInput = within(editDialog).getByLabelText(/Sĩ số tối đa/i);
    await user.clear(editCapInput);
    await user.type(editCapInput, '10');
    await user.click(within(editDialog).getByRole('button', { name: /Cập nhật khóa học/i }));

    expect(
      await within(editDialog).findByText(
        /Sĩ số tối đa không được thấp hơn số học viên đã ghi danh \(12\)/i,
      ),
    ).toBeInTheDocument();
  });

  it('toggles publish/hide, guides hiding when enrolledCount > 0 or 409 COURSE_HAS_ENROLLMENTS, deletes empty course via ConfirmDialog, and opens enrollment roster', async () => {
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
      makeCourse({
        id: '01950000-0000-7000-8000-000000000109',
        title: 'Khóa học Vừa Có Người Ghi Danh',
        enrolledCount: 0,
        capacity: 15,
        availableSeats: 15,
        status: 'PUBLISHED',
      }),
    ];

    const rosterPage1: AdminCourseEnrollment[] = [
      {
        id: '01950000-0000-7000-8000-000000000701',
        userId: '01950000-0000-7000-8000-000000000002',
        courseId: '01950000-0000-7000-8000-000000000101',
        status: 'CONFIRMED',
        enrolledAt: '2026-12-14T17:10:00.000Z',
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

      if (url.includes('/api/admin/courses/categories')) {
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
        if (id === '01950000-0000-7000-8000-000000000109') {
          return jsonResponse(
            {
              success: false,
              error: {
                code: 'COURSE_HAS_ENROLLMENTS',
                message: 'Course has enrollments',
                details: null,
              },
            },
            409,
          );
        }
        courses = courses.filter((c) => c.id !== id);
        return jsonResponse({ success: true, data: { deleted: true, id } });
      }

      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByText('Khóa học Nháp Chưa Có Học Viên')).toBeInTheDocument();

    const draftContainer = screen
      .getAllByText('Khóa học Nháp Chưa Có Học Viên')[0]
      .closest('tr, article') as HTMLElement;
    await user.click(within(draftContainer).getByRole('button', { name: /^Công khai$/i }));
    await waitFor(() => {
      expect(within(draftContainer).getByRole('button', { name: /^Ẩn$/i })).toBeInTheDocument();
    });

    await user.click(within(draftContainer).getByRole('button', { name: /^Ẩn$/i }));
    const hideConfirmDialog = await screen.findByRole('alertdialog');
    expect(
      within(hideConfirmDialog).getByText(/Xác nhận tạm ẩn khóa học/i),
    ).toBeInTheDocument();
    await user.click(within(hideConfirmDialog).getByRole('button', { name: /Tạm ẩn khóa học/i }));
    await waitFor(() => {
      expect(within(draftContainer).getByRole('button', { name: /^Công khai$/i })).toBeInTheDocument();
    });

    const fullstackContainer = screen
      .getAllByText('Lập trình Web Fullstack NestJS & React')[0]
      .closest('tr, article') as HTMLElement;
    await user.click(within(fullstackContainer).getByRole('button', { name: /Danh sách ghi danh/i }));

    const rosterDialog = await screen.findByRole('dialog');
    expect(await within(rosterDialog).findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(within(rosterDialog).getByText('student@pkstech.com.vn')).toBeInTheDocument();
    expect(within(rosterDialog).getByText('2026-12-15 00:10')).toBeInTheDocument();

    await user.click(within(rosterDialog).getByRole('button', { name: /Đóng bảng điều khiển/i }));

    await user.click(within(fullstackContainer).getByRole('button', { name: /Xóa/i }));
    const guideDialog = await screen.findByRole('alertdialog');
    expect(
      within(guideDialog).getByText(/Không thể xóa khóa học đã có học viên/i),
    ).toBeInTheDocument();
    await user.click(within(guideDialog).getByRole('button', { name: /Chuyển sang trạng thái Ẩn/i }));

    await waitFor(() => {
      expect(within(fullstackContainer).getByText(/Đang ẩn/i)).toBeInTheDocument();
    });

    await user.click(within(fullstackContainer).getByRole('button', { name: /Xóa/i }));
    const alreadyHiddenDialog = await screen.findByRole('alertdialog');
    expect(
      within(alreadyHiddenDialog).getByText(/hiện đã ở trạng thái Ẩn/i),
    ).toBeInTheDocument();
    expect(
      within(alreadyHiddenDialog).queryByRole('button', { name: /Chuyển sang trạng thái Ẩn/i }),
    ).toBeNull();
    await user.click(within(alreadyHiddenDialog).getByRole('button', { name: /^Đã hiểu$/i }));
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });

    const raceCourseContainer = screen
      .getAllByText('Khóa học Vừa Có Người Ghi Danh')[0]
      .closest('tr, article') as HTMLElement;
    await user.click(within(raceCourseContainer).getByRole('button', { name: /Xóa/i }));
    const raceDialog = await screen.findByRole('alertdialog');
    await user.click(within(raceDialog).getByRole('button', { name: /Xóa vĩnh viễn/i }));

    const hideBtnAfterConflict = await within(raceDialog).findByRole('button', {
      name: /Chuyển sang trạng thái Ẩn/i,
    });
    await user.click(hideBtnAfterConflict);
    await waitFor(() => {
      expect(within(raceCourseContainer).getByText(/Đang ẩn/i)).toBeInTheDocument();
    });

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

it('blocks editing stale list data until course detail loads successfully', async () => {
  const user = userEvent.setup();
  const course = makeCourse();
  let failed = true;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith('/categories')) return jsonResponse({ success: true, data: [] });
    if (path.endsWith(course.id)) {
      if (failed) return jsonResponse({ success: false }, 500);
      return jsonResponse({ success: true, data: { ...course, title: 'Tên mới trên máy chủ' } });
    }
    return jsonResponse({ success: true, data: [course], meta: { page: 1, totalPages: 1 } });
  });
  window.history.pushState({}, '', '/admin');
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Chỉnh sửa' }));
  const dialog = within(await screen.findByRole('dialog'));
  expect(await dialog.findByRole('alert')).toBeInTheDocument();
  expect(dialog.queryByRole('button', { name: 'Cập nhật khóa học' })).toBeNull();
  failed = false;
  await user.click(dialog.getByRole('button', { name: 'Thử lại' }));
  expect(await dialog.findByDisplayValue('Tên mới trên máy chủ')).toBeInTheDocument();
});

it('returns to page one after deleting the only course on page two', async () => {
  const user = userEvent.setup();
  let deleted = false;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/categories')) return jsonResponse({ success: true, data: [] });
    if (init?.method === 'DELETE') {
      deleted = true;
      return jsonResponse({ success: true, data: { deleted } });
    }
    const page = Number(url.searchParams.get('page'));
    const data = page === 1 ? [makeCourse()] : deleted ? [] :
      [makeCourse({ id: 'last', title: 'Khóa cuối trang hai', enrolledCount: 0 })];
    return jsonResponse({
      success: true, data,
      meta: { page, limit: 10, totalItems: deleted ? 10 : 11, totalPages: deleted ? 1 : 2,
        hasNextPage: !deleted && page === 1, hasPrevPage: page > 1 },
    });
  });
  window.history.pushState({}, '', '/admin');
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Trang sau' }));
  await screen.findByText('Khóa cuối trang hai');
  await user.click(screen.getByRole('button', { name: 'Xóa' }));
  await user.click(await screen.findByRole('button', { name: 'Xóa vĩnh viễn' }));
  expect(await screen.findByText(makeCourse().title)).toBeInTheDocument();
  expect(deleted).toBe(true);
});
