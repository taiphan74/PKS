import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ApiErrorBody, ValidationFieldError } from './types';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorBody['details'];
  readonly handledUnauthorized: boolean;

  constructor(
    status: number,
    code: string,
    message: string,
    details: ApiErrorBody['details'] = null,
    handledUnauthorized = false,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.handledUnauthorized = handledUnauthorized;
  }
}

const VIETNAMESE_ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Dữ liệu nhập vào chưa hợp lệ. Vui lòng kiểm tra lại các trường thông tin.',
  CAPACITY_BELOW_ENROLLED: 'Sĩ số tối đa không được thấp hơn số học viên đã ghi danh hiện tại.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không chính xác.',
  FORBIDDEN: 'Bạn không có quyền truy cập chức năng này.',
  COURSE_NOT_FOUND: 'Không tìm thấy khóa học hoặc khóa học hiện không khả dụng.',
  USER_NOT_FOUND: 'Không tìm thấy thông tin người dùng.',
  NOT_FOUND: 'Không tìm thấy tài nguyên yêu cầu.',
  EMAIL_ALREADY_EXISTS: 'Email này đã được đăng ký trong hệ thống.',
  ALREADY_ENROLLED: 'Bạn đã ghi danh khóa học này trước đó.',
  COURSE_FULL: 'Khóa học đã đủ sĩ số tối đa và không thể nhận thêm học viên.',
  COURSE_NOT_AVAILABLE: 'Khóa học hiện đã tạm ẩn và không tiếp nhận ghi danh.',
  COURSE_HAS_ENROLLMENTS:
    'Không thể xóa khóa học đã có học viên ghi danh. Vui lòng chuyển sang trạng thái Ẩn.',
  INTERNAL_SERVER_ERROR: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
  NETWORK_ERROR: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.',
};

export function isHandledUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiClientError && error.handledUnauthorized;
}

export function localizeApiError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'CAPACITY_BELOW_ENROLLED' && error.details && !Array.isArray(error.details)) {
      const enrolledCount = error.details.enrolledCount;
      if (typeof enrolledCount === 'number') {
        return `Sĩ số tối đa không được thấp hơn số học viên đã ghi danh hiện tại (${enrolledCount} học viên).`;
      }
    }
    return (
      VIETNAMESE_ERROR_MESSAGES[error.code] ??
      error.message ??
      VIETNAMESE_ERROR_MESSAGES.INTERNAL_SERVER_ERROR
    );
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return VIETNAMESE_ERROR_MESSAGES.INTERNAL_SERVER_ERROR;
}

export function applyValidationErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  allowedFields: readonly (keyof T & string)[],
): boolean {
  if (!(error instanceof ApiClientError) || !Array.isArray(error.details)) {
    return false;
  }

  let applied = false;
  for (const item of error.details as ValidationFieldError[]) {
    if (
      item &&
      typeof item.field === 'string' &&
      allowedFields.includes(item.field as keyof T & string) &&
      Array.isArray(item.messages) &&
      item.messages.length > 0
    ) {
      setError(item.field as Path<T>, {
        type: 'server',
        message: item.messages[0],
      });
      applied = true;
    }
  }
  return applied;
}
