import { Course, CourseStatus } from '@prisma/client';
import { formatVietnamDate } from '../common/utils/date';

export type AvailabilityStatus = 'FULL' | 'AVAILABLE';

export interface LockedCourseRow {
  id: string;
  capacity: number;
  enrolled_count: number;
  status: CourseStatus;
}

export interface CourseResponseDto {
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

export interface CourseDetailResponseDto extends CourseResponseDto {
  isEnrolled: boolean;
}

export function mapCourseToResponse(course: Course): CourseResponseDto {
  const availableSeats = Math.max(0, course.capacity - course.enrolledCount);
  const isFull = course.enrolledCount >= course.capacity;

  return {
    id: course.id,
    title: course.title,
    category: course.category,
    instructorName: course.instructorName,
    shortDescription: course.shortDescription,
    description: course.description,
    tuitionFee: course.tuitionFee,
    capacity: course.capacity,
    enrolledCount: course.enrolledCount,
    availableSeats,
    isFull,
    availabilityStatus: isFull ? 'FULL' : 'AVAILABLE',
    status: course.status,
    createdAt: formatVietnamDate(course.createdAt),
    updatedAt: formatVietnamDate(course.updatedAt),
  };
}

export function mapCourseToDetailResponse(
  course: Course,
  isEnrolled: boolean,
): CourseDetailResponseDto {
  return {
    ...mapCourseToResponse(course),
    isEnrolled,
  };
}
