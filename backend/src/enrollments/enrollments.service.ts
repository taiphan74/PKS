import { HttpStatus, Injectable } from '@nestjs/common';
import { CourseStatus, EnrollmentStatus, Prisma } from '@prisma/client';
import {
  buildPaginatedResponse,
  PaginatedResponse,
  PaginationQueryDto,
} from '../common/dto/pagination.dto';
import { DomainException } from '../common/exceptions/domain.exception';
import { formatVietnamDate } from '../common/utils/date';
import { CourseResponseDto, mapCourseToResponse } from '../courses/courses.mapper';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';

interface LockedCourseForEnrollment {
  id: string;
  capacity: number;
  enrolled_count: number;
  status: CourseStatus;
}

export interface StudentEnrollmentResponseDto {
  id: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  enrolledDate: string;
  course: CourseResponseDto;
}

export interface AdminCourseEnrollmentResponseDto {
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

@Injectable()
export class EnrollmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async enroll(
    userId: string,
    dto: CreateEnrollmentDto,
  ): Promise<StudentEnrollmentResponseDto> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const lockedRows = await tx.$queryRaw<LockedCourseForEnrollment[]>`
          SELECT id, capacity, enrolled_count, status
          FROM courses
          WHERE id = ${dto.courseId}::uuid
          FOR UPDATE
        `;

        const locked = lockedRows[0];
        if (!locked) {
          throw new DomainException(
            'COURSE_NOT_FOUND',
            'Course not found',
            HttpStatus.NOT_FOUND,
          );
        }

        if (locked.status !== CourseStatus.PUBLISHED) {
          throw new DomainException(
            'COURSE_NOT_AVAILABLE',
            'Course is not available for enrollment',
            HttpStatus.CONFLICT,
          );
        }

        const existing = await tx.enrollment.findUnique({
          where: {
            userId_courseId: {
              userId,
              courseId: dto.courseId,
            },
          },
          select: { id: true },
        });

        if (existing) {
          throw new DomainException(
            'ALREADY_ENROLLED',
            'You are already enrolled in this course',
            HttpStatus.CONFLICT,
          );
        }

        if (locked.enrolled_count >= locked.capacity) {
          throw new DomainException(
            'COURSE_FULL',
            'Course has reached maximum capacity',
            HttpStatus.CONFLICT,
          );
        }

        const enrollment = await tx.enrollment.create({
          data: {
            userId,
            courseId: dto.courseId,
            status: EnrollmentStatus.CONFIRMED,
          },
        });

        const updatedCourse = await tx.course.update({
          where: { id: dto.courseId },
          data: {
            enrolledCount: {
              increment: 1,
            },
          },
        });

        return {
          id: enrollment.id,
          userId: enrollment.userId,
          courseId: enrollment.courseId,
          status: enrollment.status,
          enrolledAt: enrollment.enrolledAt.toISOString(),
          enrolledDate: formatVietnamDate(enrollment.enrolledAt),
          course: mapCourseToResponse(updatedCourse),
        };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new DomainException(
            'ALREADY_ENROLLED',
            'You are already enrolled in this course',
            HttpStatus.CONFLICT,
          );
        }
        if (error.code === 'P2003') {
          throw new DomainException(
            'USER_NOT_FOUND',
            'Authenticated user not found',
            HttpStatus.NOT_FOUND,
          );
        }
      }
      throw error;
    }
  }

  async listMyEnrollments(
    userId: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<StudentEnrollmentResponseDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.EnrollmentWhereInput = {
      userId,
    };

    const [enrollments, totalItems] = await this.prisma.$transaction([
      this.prisma.enrollment.findMany({
        where,
        include: {
          course: true,
        },
        orderBy: {
          enrolledAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.enrollment.count({ where }),
    ]);

    const items: StudentEnrollmentResponseDto[] = enrollments.map((enrollment) => ({
      id: enrollment.id,
      userId: enrollment.userId,
      courseId: enrollment.courseId,
      status: enrollment.status,
      enrolledAt: enrollment.enrolledAt.toISOString(),
      enrolledDate: formatVietnamDate(enrollment.enrolledAt),
      course: mapCourseToResponse(enrollment.course),
    }));

    return buildPaginatedResponse(items, totalItems, page, limit);
  }

  async listCourseEnrollmentsForAdmin(
    courseId: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<AdminCourseEnrollmentResponseDto>> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        title: true,
      },
    });

    if (!course) {
      throw new DomainException(
        'COURSE_NOT_FOUND',
        'Course not found',
        HttpStatus.NOT_FOUND,
      );
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.EnrollmentWhereInput = {
      courseId,
    };

    const [enrollments, totalItems] = await this.prisma.$transaction([
      this.prisma.enrollment.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
        orderBy: {
          enrolledAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.enrollment.count({ where }),
    ]);

    const items: AdminCourseEnrollmentResponseDto[] = enrollments.map((enrollment) => ({
      id: enrollment.id,
      userId: enrollment.userId,
      courseId: enrollment.courseId,
      status: enrollment.status,
      enrolledAt: enrollment.enrolledAt.toISOString(),
      enrolledDate: formatVietnamDate(enrollment.enrolledAt),
      student: {
        id: enrollment.user.id,
        fullName: enrollment.user.fullName,
        email: enrollment.user.email,
      },
      course: {
        id: course.id,
        title: course.title,
      },
    }));

    return buildPaginatedResponse(items, totalItems, page, limit);
  }
}
