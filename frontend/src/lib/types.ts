export type UserRole = 'STUDENT' | 'ADMIN';
export type CourseStatus = 'PUBLISHED' | 'HIDDEN';
export type AvailabilityStatus = 'FULL' | 'AVAILABLE';
export type EnrollmentStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthPayload {
  accessToken: string;
  user: User;
}

export interface Course {
  id: string;
  title: string;
  category: string;
  instructorName: string;
  shortDescription: string;
  description: string;
  tuitionFee: number;
  capacity: number;
  enrolledCount: number;
  availableSeats: number;
  isFull: boolean;
  availabilityStatus: AvailabilityStatus;
  status: CourseStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CourseDetail extends Course {
  isEnrolled: boolean;
}

export interface StudentEnrollment {
  id: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  enrolledDate: string;
  course: Course;
}

export interface AdminCourseEnrollment {
  id: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  enrolledDate: string;
  student: {
    id: string;
    fullName: string;
    email: string;
  };
  course: {
    id: string;
    title: string;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface SuccessEnvelope<T> {
  success: true;
  data: T;
}

export interface PaginatedEnvelope<T> {
  success: true;
  data: T[];
  meta: PaginationMeta;
}

export interface ValidationFieldError {
  field: string;
  messages: string[];
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details: ValidationFieldError[] | Record<string, unknown> | null;
}

export interface ErrorEnvelope {
  success: false;
  error: ApiErrorBody;
}
