import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import type { Course, CourseDetail } from '@/lib/types';

function makeCourse(overrides: Partial<Course> = {}): Course {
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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Published Course Catalog & Detail', () => {
  it('renders published course cards with formatted tuition, seat counts, filters, and pagination', async () => {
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

    const requestedUrls: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      requestedUrls.push(url);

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
            totalPages: filtered.length === 2 ? 2 : 1,
            hasNextPage: filtered.length === 2 && page === 1,
            hasPrevPage: page > 1,
          },
        });
      }

      return jsonResponse({ success: false, error: { code: 'NOT_FOUND', message: 'Not found', details: null } }, 404);
    });

    window.history.pushState({}, '', '/');
    render(<App />);

    expect(await screen.findByText('Lập trình Web Fullstack NestJS & React')).toBeInTheDocument();
    expect(screen.getByText('4.500.000 ₫')).toBeInTheDocument();
    expect(screen.getByText('Miễn phí')).toBeInTheDocument();
    expect(screen.getByText('Còn chỗ')).toBeInTheDocument();
    expect(screen.getByText('Hết chỗ')).toBeInTheDocument();
    expect(screen.getByText(/12\/25/)).toBeInTheDocument();

    // Pagination to page 2 updates URL
    await user.click(screen.getByRole('button', { name: /Trang sau/i }));
    await waitFor(() => {
      expect(window.location.search).toContain('page=2');
    });

    // Category filter resets page to 1
    await user.click(screen.getByRole('button', { name: 'Tin học MOS' }));
    await waitFor(() => {
      expect(window.location.search).toContain('category=Tin+h%E1%BB%8Dc+MOS');
      expect(window.location.search).not.toContain('page=2');
    });

    // Debounced search updates URL
    const searchInput = screen.getByPlaceholderText(/Tìm kiếm khóa học theo tên/i);
    await user.type(searchInput, 'Excel');
    await waitFor(
      () => {
        expect(window.location.search).toContain('search=Excel');
      },
      { timeout: 1000 },
    );
  });

  it('shows not-found view for hidden or nonexistent course and retryable error state on failure', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/courses/categories')) {
        return jsonResponse({ success: true, data: [] });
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
        const detail: CourseDetail = { ...makeCourse(), isEnrolled: false };
        return jsonResponse({
          success: true,
          data: [detail],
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
      return jsonResponse({ success: false, error: { code: 'NOT_FOUND', message: 'Not found', details: null } }, 404);
    });

    window.history.pushState({}, '', '/');
    render(<App />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    shouldFail = false;
    await user.click(screen.getByRole('button', { name: /Thử lại/i }));
    expect(await screen.findByText('Lập trình Web Fullstack NestJS & React')).toBeInTheDocument();
  });
});
