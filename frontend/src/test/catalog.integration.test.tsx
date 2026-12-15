import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { useAuthStore } from '@/features/auth/auth.store';
import {
  adminUser,
  jsonResponse,
  makeCourse,
  makeCourseDetail,
  resetAuthState,
} from './test-utils';

beforeEach(() => {
  resetAuthState();
});

describe('Published Course Catalog & Detail', () => {
  it('renders published course cards with formatted tuition, seat counts, filters, empty state, and pagination', async () => {
    const user = userEvent.setup();
    const openCourse = makeCourse();
    const fullCourse = makeCourse({
      id: '01950000-0000-7000-8000-000000000102',
      title: 'MOS Excel Chuyên Sâu Miễn Phí',
      category: 'Tin học MOS',
      instructorName: 'Cô Trần Thị Lan Anh',
      tuitionFee: 0,
      capacity: 20,
      enrolledCount: 20,
      availableSeats: 0,
      isFull: true,
      availabilityStatus: 'FULL',
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);

      if (url.includes('/api/courses/categories')) {
        return jsonResponse({
          success: true,
          data: ['Co-op IT', 'Tin học MOS'],
        });
      }

      if (url.includes('/api/courses')) {
        const parsed = new URL(url);
        const search = parsed.searchParams.get('search') ?? '';
        const category = parsed.searchParams.get('category') ?? '';
        const page = Number(parsed.searchParams.get('page') ?? '1');

        const filtered = [openCourse, fullCourse].filter((item) => {
          const matchesSearch = !search || item.title.toLowerCase().includes(search.toLowerCase());
          const matchesCat = !category || item.category === category;
          return matchesSearch && matchesCat;
        });

        return jsonResponse({
          success: true,
          data: filtered,
          meta: {
            page,
            limit: 6,
            totalItems: filtered.length === 2 ? 7 : filtered.length,
            totalPages: filtered.length === 2 ? 2 : filtered.length === 0 ? 0 : 1,
            hasNextPage: filtered.length === 2 && page === 1,
            hasPrevPage: page > 1,
          },
        });
      }

      return jsonResponse(
        { success: false, error: { code: 'NOT_FOUND', message: 'Not found', details: null } },
        404,
      );
    });

    window.history.pushState({}, '', '/');
    render(<App />);

    expect(await screen.findByText('Lập trình Web Fullstack NestJS & React')).toBeInTheDocument();
    const shortcut = screen.getByRole('link', { name: 'Khám phá khóa học' });
    const search = screen.getByRole('searchbox', { name: 'Tìm kiếm khóa học theo tên' });
    expect(search.id).toBeTruthy();
    expect(shortcut).toHaveAttribute('href', `#${search.id}`);
    for (const course of [openCourse, fullCourse]) {
      const meter = screen.getByRole('meter', { name: `Sĩ số ${course.title}` });
      expect(meter).toHaveAttribute('value', String(course.enrolledCount));
      expect(meter).toHaveAttribute('max', String(course.capacity));
    }
    expect(screen.getByText('4.500.000 ₫')).toBeInTheDocument();
    expect(screen.getByText('Miễn phí')).toBeInTheDocument();
    expect(screen.getByText('Còn chỗ')).toBeInTheDocument();
    expect(screen.getByText('Hết chỗ')).toBeInTheDocument();
    expect(screen.getByText(/12\/25/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Trang sau/i }));
    await waitFor(() => {
      expect(window.location.search).toContain('page=2');
    });

    await user.click(screen.getByRole('button', { name: 'Tin học MOS' }));
    await waitFor(() => {
      expect(window.location.search).toContain('category=Tin+h%E1%BB%8Dc+MOS');
      expect(window.location.search).not.toContain('page=2');
    });

    const searchInput = screen.getByPlaceholderText(/Tìm kiếm khóa học theo tên/i);
    await user.type(searchInput, 'KhongTonTai');
    expect(await screen.findByText(/Không tìm thấy khóa học phù hợp/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Xóa bộ lọc tìm kiếm/i }));
    expect(await screen.findByText('Lập trình Web Fullstack NestJS & React')).toBeInTheDocument();
  });

  it('shows retryable error state on failure, 404 for hidden/unknown routes, and read-only view for Admin', async () => {
    const user = userEvent.setup();
    let shouldFail = true;
    const courseId = '01950000-0000-7000-8000-000000000101';

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/courses/categories')) {
        return jsonResponse({ success: true, data: [] });
      }
      if (url.includes('/api/courses/not-a-uuid')) {
        return jsonResponse(
          {
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'Invalid UUID', details: null },
          },
          400,
        );
      }
      if (url.includes('/api/courses/01950000-0000-7000-8000-000000000999')) {
        return jsonResponse(
          {
            success: false,
            error: { code: 'COURSE_NOT_FOUND', message: 'Course not found', details: null },
          },
          404,
        );
      }
      if (url.includes(`/api/courses/${courseId}`)) {
        return jsonResponse({
          success: true,
          data: makeCourseDetail({ id: courseId }),
        });
      }
      if (url.includes('/api/courses')) {
        if (shouldFail) {
          return jsonResponse(
            {
              success: false,
              error: { code: 'INTERNAL_SERVER_ERROR', message: 'Server error', details: null },
            },
            500,
          );
        }
        return jsonResponse({
          success: true,
          data: [makeCourse()],
          meta: {
            page: 1,
            limit: 6,
            totalItems: 1,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        });
      }
      return jsonResponse(
        { success: false, error: { code: 'NOT_FOUND', message: 'Not found', details: null } },
        404,
      );
    });

    window.history.pushState({}, '', '/');
    render(<App />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    shouldFail = false;
    await user.click(screen.getByRole('button', { name: /Thử lại/i }));
    expect(await screen.findByText('Lập trình Web Fullstack NestJS & React')).toBeInTheDocument();

    cleanup();

    window.history.pushState({}, '', '/courses/01950000-0000-7000-8000-000000000999');
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Không tìm thấy khóa học/i })).toBeInTheDocument();

    cleanup();

    window.history.pushState({}, '', '/courses/not-a-uuid');
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Không tìm thấy khóa học/i })).toBeInTheDocument();

    cleanup();

    window.history.pushState({}, '', '/duong-dan-khong-ton-tai');
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Không tìm thấy trang yêu cầu/i })).toBeInTheDocument();

    cleanup();

    localStorage.setItem('pks_portal_access_token', 'admin-token');
    useAuthStore.setState({ token: 'admin-token', user: adminUser, isHydrating: false });
    window.history.pushState({}, '', `/courses/${courseId}`);
    render(<App />);

    expect(await screen.findByText(/Quản trị viên không sử dụng chức năng ghi danh học viên/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Mở trang quản trị khóa học/i })).toHaveAttribute(
      'href',
      '/admin',
    );
    expect(screen.queryByRole('button', { name: /Ghi danh khóa học/i })).not.toBeInTheDocument();
  });

  it('recovers an out-of-range page and lets users retry category loading', async () => {
    const user = userEvent.setup();
    let attempts = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/categories')) {
        if (++attempts === 1) return jsonResponse({ success: false }, 500);
        return jsonResponse({ success: true, data: ['Co-op IT'] });
      }
      const page = Number(url.searchParams.get('page'));
      return jsonResponse({
        success: true,
        data: page === 1 ? [makeCourse()] : [],
        meta: { page, limit: 6, totalItems: 1, totalPages: 1, hasNextPage: false, hasPrevPage: page > 1 },
      });
    });
    window.history.pushState({}, '', '/?search=React&page=9');
    render(<App />);
    expect(await screen.findByText(makeCourse().title)).toBeInTheDocument();
    expect(window.location.search).toBe('?search=React');
    await user.click(await screen.findByRole('button', { name: /Thử lại/i }));
    expect(await screen.findByRole('button', { name: 'Co-op IT' })).toBeInTheDocument();
  });
});
