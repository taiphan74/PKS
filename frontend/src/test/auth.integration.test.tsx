import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { useAuthStore } from '@/features/auth/auth.store';
import type { User } from '@/lib/types';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const studentUser: User = {
  id: '01950000-0000-7000-8000-000000000002',
  fullName: 'Nguyễn Văn An',
  email: 'student@pkstech.com.vn',
  role: 'STUDENT',
  createdAt: '2026-12-14',
};

const adminUser: User = {
  id: '01950000-0000-7000-8000-000000000001',
  fullName: 'Quản trị viên PKS',
  email: 'admin@pkstech.com.vn',
  role: 'ADMIN',
  createdAt: '2026-12-14',
};

beforeEach(() => {
  localStorage.clear();
  useAuthStore.setState({ token: null, user: null, isHydrating: false });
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

  it('registers a new Student and binds server EMAIL_ALREADY_EXISTS cleanly', async () => {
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
      if (url.includes('/api/courses/categories')) {
        return jsonResponse({ success: true, data: [] });
      }
      if (url.includes('/api/courses')) {
        return jsonResponse({
          success: true,
          data: [],
          meta: {
            page: 1,
            limit: 6,
            totalItems: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPrevPage: false,
          },
        });
      }
      return jsonResponse({ success: true, data: [] });
    });

    window.history.pushState({}, '', '/register');
    render(<App />);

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
      expect(window.location.pathname).toBe('/');
    });
    expect(screen.getByText('Lê Minh Thư')).toBeInTheDocument();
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

    // Student visiting /admin sees 403 access denied without logging out
    expect(await screen.findByText(/Không có quyền truy cập/i)).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Văn An')).toBeInTheDocument();

    // Logout clears session cleanly
    await user.click(screen.getByRole('button', { name: /Đăng xuất/i }));
    await waitFor(() => {
      expect(localStorage.getItem('pks_portal_access_token')).toBeNull();
    });

    cleanup();

    // Simulate reload with an expired token -> redirects to /login and shows Toast
    meValid = false;
    localStorage.setItem('pks_portal_access_token', 'expired-token');
    useAuthStore.setState({ token: 'expired-token', user: null, isHydrating: true });
    window.history.pushState({}, '', '/my-courses');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /Đăng nhập hệ thống/i })).toBeInTheDocument();
    const toasts = await screen.findAllByText(/Phiên đăng nhập đã hết hạn/i);
    expect(toasts.length).toBeGreaterThanOrEqual(1);
  });
});
