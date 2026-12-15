import { toast } from 'sonner';
import { useAuthStore } from '@/features/auth/auth.store';
import { ApiClientError } from './errors';
import type { ErrorEnvelope } from './types';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(
  /\/+$/,
  '',
);

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  auth?: boolean;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | undefined | null>,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`, window.location.origin);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, query, auth = true, headers: customHeaders, ...rest } = options;

  const token = auth ? useAuthStore.getState().token : null;
  const headers = new Headers(customHeaders);

  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (
      rest.signal?.aborted ||
      (error instanceof DOMException && error.name === 'AbortError')
    ) {
      throw error;
    }
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Không thể kết nối đến máy chủ. Vui lòng thử lại.',
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  let parsed: unknown = null;

  if (contentType.includes('application/json')) {
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }
  }

  rest.signal?.throwIfAborted();

  if (!response.ok) {
    const errEnvelope =
      parsed && typeof parsed === 'object' && 'error' in parsed
        ? (parsed as ErrorEnvelope).error
        : null;

    const code =
      errEnvelope?.code ?? (response.status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_SERVER_ERROR');
    const message = errEnvelope?.message ?? response.statusText ?? 'Đã xảy ra lỗi';
    const details = errEnvelope?.details ?? null;
    const handledUnauthorized = response.status === 401 && Boolean(token);

    if (handledUnauthorized && useAuthStore.getState().token === token) {
      useAuthStore.getState().clearSession();
      toast.error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
    }

    throw new ApiClientError(response.status, code, message, details, handledUnauthorized);
  }

  return parsed as T;
}
