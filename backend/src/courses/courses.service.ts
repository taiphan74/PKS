import { HttpStatus, Injectable } from '@nestjs/common';
import { CourseStatus, EnrollmentStatus, Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import {
  buildPaginatedResponse,
  PaginatedResponse,
  resolvePagination,
} from '../common/dto/pagination.dto';
import { DomainException } from '../common/exceptions/domain.exception';
import { PrismaService } from '../prisma/prisma.service';
import {
  CourseDetailResponseDto,
  CourseResponseDto,
  LockedCourseRow,
  mapCourseToDetailResponse,
  mapCourseToResponse,
} from './courses.mapper';
import { AdminListCoursesQueryDto } from './dto/admin-list-courses-query.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { ListCoursesQueryDto } from './dto/list-courses-query.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublished(query: ListCoursesQueryDto): Promise<PaginatedResponse<CourseResponseDto>> {
    return this.paginateCourses(
      this.buildCourseWhere({
        status: CourseStatus.PUBLISHED,
        category: query.category,
        search: query.search,
      }),
      query,
    );
  }

  async listPublishedCategories(): Promise<string[]> {
    const rows = await this.prisma.course.findMany({
      where: { status: CourseStatus.PUBLISHED },
      distinct: ['category'],
      select: { category: true },
      orderBy: { category: 'asc' },
    });

    return rows.map((row) => row.category);
  }

  async listAllCategories(): Promise<string[]> {
    const rows = await this.prisma.course.findMany({
      distinct: ['category'],
      select: { category: true },
      orderBy: { category: 'asc' },
    });

    return rows.map((row) => row.category);
  }

  async getPublishedDetail(
    courseId: string,
    user?: AuthenticatedUser | null,
  ): Promise<CourseDetailResponseDto> {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        status: CourseStatus.PUBLISHED,
      },
    });

    if (!course) {
      throw new DomainException(
        'COURSE_NOT_FOUND',
        'Course not found',
        HttpStatus.NOT_FOUND,
      );
    }

    let isEnrolled = false;
    if (user?.id) {
      const enrollment = await this.prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: user.id,
            courseId: course.id,
          },
        },
        select: { status: true },
      });
      isEnrolled = enrollment?.status === EnrollmentStatus.CONFIRMED;
    }

    return mapCourseToDetailResponse(course, isEnrolled);
  }

  async adminList(
    query: AdminListCoursesQueryDto,
  ): Promise<PaginatedResponse<CourseResponseDto>> {
    return this.paginateCourses(
      this.buildCourseWhere({
        status: query.status,
        category: query.category,
        search: query.search,
      }),
      query,
    );
  }

  async adminGetDetail(courseId: string): Promise<CourseResponseDto> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new DomainException(
        'COURSE_NOT_FOUND',
        'Course not found',
        HttpStatus.NOT_FOUND,
      );
    }

    return mapCourseToResponse(course);
  }

  async adminCreate(dto: CreateCourseDto): Promise<CourseResponseDto> {
    const course = await this.prisma.course.create({
      data: {
        title: dto.title,
        category: dto.category,
        instructorName: dto.instructorName,
        shortDescription: dto.shortDescription,
        description: dto.description,
        tuitionFee: dto.tuitionFee,
        capacity: dto.capacity,
        enrolledCount: 0,
        status: dto.status ?? CourseStatus.PUBLISHED,
      },
    });

    return mapCourseToResponse(course);
  }

  async adminUpdate(courseId: string, dto: UpdateCourseDto): Promise<CourseResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<LockedCourseRow[]>`
        SELECT id, capacity, enrolled_count, status
        FROM courses
        WHERE id = ${courseId}::uuid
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

      if (dto.capacity !== undefined && dto.capacity < locked.enrolled_count) {
        throw new DomainException(
          'CAPACITY_BELOW_ENROLLED',
          'Course capacity cannot be lower than current enrolled count',
          HttpStatus.BAD_REQUEST,
          {
            enrolledCount: locked.enrolled_count,
            requestedCapacity: dto.capacity,
          },
        );
      }

      const updated = await tx.course.update({
        where: { id: courseId },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.category !== undefined ? { category: dto.category } : {}),
          ...(dto.instructorName !== undefined
            ? { instructorName: dto.instructorName }
            : {}),
          ...(dto.shortDescription !== undefined
            ? { shortDescription: dto.shortDescription }
            : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.tuitionFee !== undefined ? { tuitionFee: dto.tuitionFee } : {}),
          ...(dto.capacity !== undefined ? { capacity: dto.capacity } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
        },
      });

      return mapCourseToResponse(updated);
    });
  }

  async adminDelete(courseId: string): Promise<{ deleted: true; id: string }> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const lockedRows = await tx.$queryRaw<LockedCourseRow[]>`
          SELECT id, capacity, enrolled_count, status
          FROM courses
          WHERE id = ${courseId}::uuid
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

        if (locked.enrolled_count > 0) {
          throw new DomainException(
            'COURSE_HAS_ENROLLMENTS',
            'Cannot delete a course that already has enrollments. Switch its status to HIDDEN instead.',
            HttpStatus.CONFLICT,
            {
              enrolledCount: locked.enrolled_count,
            },
          );
        }

        await tx.course.delete({
          where: { id: courseId },
        });

        return { deleted: true as const, id: courseId };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new DomainException(
          'COURSE_HAS_ENROLLMENTS',
          'Cannot delete a course that already has enrollments. Switch its status to HIDDEN instead.',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  private buildCourseWhere(filters: {
    status?: CourseStatus;
    category?: string;
    search?: string;
  }): Prisma.CourseWhereInput {
    return {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.search
        ? {
            title: {
              contains: filters.search,
              mode: 'insensitive',
            },
          }
        : {}),
    };
  }

  private async paginateCourses(
    where: Prisma.CourseWhereInput,
    query: ListCoursesQueryDto,
  ): Promise<PaginatedResponse<CourseResponseDto>> {
    const { page, limit, skip } = resolvePagination(query);

    const [courses, totalItems] = await this.prisma.$transaction([
      this.prisma.course.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.course.count({ where }),
    ]);

    return buildPaginatedResponse(
      courses.map(mapCourseToResponse),
      totalItems,
      page,
      limit,
    );
  }
}
