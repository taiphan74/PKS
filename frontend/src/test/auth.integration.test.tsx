import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/features/auth/auth.store';
import { adminUser, jsonResponse, resetAuthState, studentUser } from './test-utils';

beforeEach(() => {
  resetAuthState();
});

describe('Authentication, Demo Quick-Fill & Role Guards', () => {
  it('populates Student and Admin demo credentials without auto-submitting, and redirects Admin directly to /admin', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/api/auth/login') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        if (body.email === 'admin@pkstech.com.vn' && body.password === 'Admin@123') {
          return jsonResponse({
            success: true,
            data: { accessToken: 'admin-jwt-token', user: adminUser },
          });
        }
      }
      if (url.includes('/api/admin/courses')) {
        return jsonResponse({
          success: true,
          data: [],
          meta: {
            page: 1,
            limit: 10,
            totalItems: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPrevPage: false,
          },
        });
      }
      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', '/login');
    render(<App />);

    const studentDemoBtn = await screen.findByRole('button', { name: /Student Demo/i });
    const adminDemoBtn = screen.getByRole('button', { name: /Admin Demo/i });

    await user.click(studentDemoBtn);
    const emailInput = screen.getByLabelText(/Email/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/Mật khẩu/i) as HTMLInputElement;
    expect(emailInput.value).toBe('student@pkstech.com.vn');
    expect(passwordInput.value).toBe('Student@123');
    expect(fetchSpy).not.toHaveBeenCalled();

    await user.click(adminDemoBtn);
    expect(emailInput.value).toBe('admin@pkstech.com.vn');
    expect(passwordInput.value).toBe('Admin@123');
    expect(fetchSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /^Đăng nhập$/i }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/admin');
    });
    expect(screen.getByText('Quản trị viên PKS')).toBeInTheDocument();
  });

  it('registers a new Student, preserves returnTo across login/register, and binds server EMAIL_ALREADY_EXISTS', async () => {
    const user = userEvent.setup();
    let attempt = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/api/auth/register') && init?.method === 'POST') {
        attempt += 1;
        if (attempt === 1) {
          return jsonResponse(
            {
              success: false,
              error: {
                code: 'EMAIL_ALREADY_EXISTS',
                message: 'Email is already registered',
                details: null,
              },
            },
            409,
          );
        }
        return jsonResponse(
          {
            success: true,
            data: {
              accessToken: 'new-student-token',
              user: {
                ...studentUser,
                fullName: 'Lê Minh Thư',
                email: 'thu@pkstech.com.vn',
              },
            },
          },
          201,
        );
      }
      if (url.includes('/api/enrollments/my')) {
        return jsonResponse({
          success: true,
          data: [],
          meta: {
            page: 1,
            limit: 10,
            totalItems: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPrevPage: false,
          },
        });
      }
      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', '/login?returnTo=%2Fmy-courses');
    render(<App />);

    await user.click(await screen.findByRole('link', { name: /Đăng ký tài khoản mới/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/register');
      expect(window.location.search).toContain('returnTo=%2Fmy-courses');
    });

    await user.type(await screen.findByLabelText(/Họ và tên/i), 'Lê Minh Thư');
    await user.type(screen.getByLabelText(/Email/i), 'student@pkstech.com.vn');
    await user.type(screen.getByLabelText(/Mật khẩu/i), 'Student@123');
    await user.click(screen.getByRole('button', { name: /Tạo tài khoản/i }));

    const fieldError = await screen.findByText(/Email này đã được đăng ký/i, {
      selector: 'p',
    });
    expect(fieldError).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/Email/i);
    await user.clear(emailInput);
    await user.type(emailInput, 'thu@pkstech.com.vn');
    await user.click(screen.getByRole('button', { name: /Tạo tài khoản/i }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/my-courses');
    });
    expect(screen.getByText('Lê Minh Thư')).toBeInTheDocument();
  });

  it('redirects unauthenticated /my-courses and /admin to /login with returnTo', async () => {
    window.history.pushState({}, '', '/my-courses');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /Đăng nhập hệ thống/i })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(window.location.search).toBe('?returnTo=%2Fmy-courses');

    cleanup();

    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /Đăng nhập hệ thống/i })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(window.location.search).toBe('?returnTo=%2Fadmin');
  });

  it('restores Student session on reload, blocks Student from /admin with 403 without logout, and clears expired 401 session', async () => {
    const user = userEvent.setup();
    localStorage.setItem('pks_portal_access_token', 'persisted-student-token');
    useAuthStore.setState({ token: 'persisted-student-token', user: null, isHydrating: true });

    let meValid = true;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/auth/me')) {
        if (meValid) {
          return jsonResponse({ success: true, data: studentUser });
        }
        return jsonResponse(
          {
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Expired', details: null },
          },
          401,
        );
      }
      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByText(/Không có quyền truy cập/i)).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Văn An')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Đăng xuất/i }));
    await waitFor(() => {
      expect(localStorage.getItem('pks_portal_access_token')).toBeNull();
    });

    cleanup();

    meValid = false;
    localStorage.setItem('pks_portal_access_token', 'expired-token');
    useAuthStore.setState({ token: 'expired-token', user: null, isHydrating: true });
    window.history.pushState({}, '', '/my-courses');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /Đăng nhập hệ thống/i })).toBeInTheDocument();
    const toasts = await screen.findAllByText(/Phiên đăng nhập đã hết hạn/i);
    expect(toasts).toHaveLength(1);
  });

  it('ignores a late 401 from the previous session', async () => {
    useAuthStore.getState().setSession('old-token', studentUser);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({ success: false, error: { code: 'UNAUTHORIZED' } }, 401),
    );
    const pending = apiRequest('/enrollments/my');
    useAuthStore.getState().setSession('new-token', adminUser);

    await expect(pending).rejects.toMatchObject({ status: 401 });
    expect(useAuthStore.getState().token).toBe('new-token');
    expect(useAuthStore.getState().user).toEqual(adminUser);
    expect(localStorage.getItem('pks_portal_access_token')).toBe('new-token');
  });

  it('clears cached admin queries on logout so stale private data is not reused', async () => {
    const user = userEvent.setup();
    let adminFetchCount = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/admin/courses/categories')) {
        return jsonResponse({ success: true, data: ['Co-op IT'] });
      }
      if (url.includes('/api/admin/courses')) {
        adminFetchCount += 1;
        return jsonResponse({
          success: true,
          data: [],
          meta: { page: 1, limit: 10, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false },
        });
      }
      if (url.includes('/api/courses/categories')) {
        return jsonResponse({ success: true, data: [] });
      }
      if (url.includes('/api/courses')) {
        return jsonResponse({
          success: true,
          data: [],
          meta: { page: 1, limit: 6, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false },
        });
      }
      return jsonResponse({ success: true, data: [] });
    });

    useAuthStore.getState().setSession('admin-token-1', adminUser);
    window.history.pushState({}, '', '/admin');
    render(<App />);

    expect(await screen.findByText(/Quản trị danh mục khóa học/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(adminFetchCount).toBe(1);
    });

    await user.click(screen.getByRole('button', { name: /Đăng xuất/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
    });

    act(() => {
      useAuthStore.getState().setSession('admin-token-2', adminUser);
    });
    await user.click(await screen.findByRole('link', { name: /Quản trị khóa học/i }));
    await waitFor(() => {
      expect(adminFetchCount).toBe(2);
    });
  });
});
