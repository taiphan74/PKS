import { INestApplication } from '@nestjs/common';
import { CourseStatus, EnrollmentStatus, UserRole } from '@prisma/client';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createAuthenticatedActor } from './helpers/auth-fixtures';
import { resetTestDatabase } from './helpers/db-reset';
import { createTestApp } from './helpers/test-app';

describe('Courses Public & Admin (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    await resetTestDatabase(prisma);
    await app.close();
  });

  it('lists only PUBLISHED courses with derived seat fields, search, category filter, and pagination meta', async () => {
    await prisma.course.createMany({
      data: [
        {
          title: 'NestJS Backend Engineering',
          category: 'Co-op IT',
          instructorName: 'ThS. Khoa',
          shortDescription: 'REST API & PostgreSQL',
          description: 'Full description',
          tuitionFee: 4000000,
          capacity: 20,
          enrolledCount: 5,
          status: CourseStatus.PUBLISHED,
        },
        {
          title: 'MOS Excel Specialist',
          category: 'Tin học MOS',
          instructorName: 'Cô Lan',
          shortDescription: 'Excel formulas',
          description: 'Full description',
          tuitionFee: 1500000,
          capacity: 10,
          enrolledCount: 10,
          status: CourseStatus.PUBLISHED,
        },
        {
          title: 'Secret Internal Course',
          category: 'Internal Only',
          instructorName: 'Admin',
          shortDescription: 'Hidden',
          description: 'Hidden description',
          tuitionFee: 1000000,
          capacity: 15,
          enrolledCount: 0,
          status: CourseStatus.HIDDEN,
        },
      ],
    });

    const listRes = await request(app.getHttpServer())
      .get('/api/courses?page=1&limit=10')
      .expect(200);

    expect(listRes.body.success).toBe(true);
    expect(listRes.body.data).toHaveLength(2);
    expect(listRes.body.meta).toEqual({
      page: 1,
      limit: 10,
      totalItems: 2,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });

    const excelCourse = listRes.body.data.find(
      (c: { title: string }) => c.title === 'MOS Excel Specialist',
    );
    expect(excelCourse).toMatchObject({
      availableSeats: 0,
      isFull: true,
      availabilityStatus: 'FULL',
    });

    const nestCourse = listRes.body.data.find(
      (c: { title: string }) => c.title === 'NestJS Backend Engineering',
    );
    expect(nestCourse).toMatchObject({
      availableSeats: 15,
      isFull: false,
      availabilityStatus: 'AVAILABLE',
    });

    const searchRes = await request(app.getHttpServer())
      .get('/api/courses?search=nestjs&category=Co-op%20IT')
      .expect(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].title).toBe('NestJS Backend Engineering');

    const catRes = await request(app.getHttpServer())
      .get('/api/courses/categories')
      .expect(200);
    expect(catRes.body).toEqual({
      success: true,
      data: ['Co-op IT', 'Tin học MOS'],
    });
  });

  it('returns public course detail with accurate isEnrolled flag and 404 for HIDDEN courses', async () => {
    const student = await createAuthenticatedActor(app, prisma, {
      email: 'student@pkstech.com.vn',
      fullName: 'Student One',
      role: UserRole.STUDENT,
    });

    const published = await prisma.course.create({
      data: {
        title: 'Web & SEO Mastery',
        category: 'Web & SEO',
        instructorName: 'Anh Nam',
        shortDescription: 'SEO technical',
        description: 'Detailed SEO syllabus',
        tuitionFee: 2500000,
        capacity: 15,
        enrolledCount: 1,
        status: CourseStatus.PUBLISHED,
      },
    });

    const hidden = await prisma.course.create({
      data: {
        title: 'Hidden Draft Course',
        category: 'Mini-ERP',
        instructorName: 'ThS. Bảo',
        shortDescription: 'Draft',
        description: 'Draft details',
        tuitionFee: 3000000,
        capacity: 10,
        enrolledCount: 0,
        status: CourseStatus.HIDDEN,
      },
    });

    // Guest sees isEnrolled: false and YYYY-MM-DD Vietnam dates
    const guestDetail = await request(app.getHttpServer())
      .get(`/api/courses/${published.id}`)
      .expect(200);
    expect(guestDetail.body.data.isEnrolled).toBe(false);
    expect(guestDetail.body.data.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(guestDetail.body.data.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    // Invalid Bearer token on optional-auth detail endpoint returns 401 UNAUTHORIZED
    const badAuthDetail = await request(app.getHttpServer())
      .get(`/api/courses/${published.id}`)
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);
    expect(badAuthDetail.body.error.code).toBe('UNAUTHORIZED');

    // Enrolled student sees isEnrolled: true
    await prisma.enrollment.create({
      data: {
        userId: student.id,
        courseId: published.id,
        status: EnrollmentStatus.CONFIRMED,
      },
    });

    const authDetail = await request(app.getHttpServer())
      .get(`/api/courses/${published.id}`)
      .set('Authorization', `Bearer ${student.token}`)
      .expect(200);
    expect(authDetail.body.data.isEnrolled).toBe(true);

    // Hidden course returns 404 COURSE_NOT_FOUND
    const hiddenDetail = await request(app.getHttpServer())
      .get(`/api/courses/${hidden.id}`)
      .expect(404);
    expect(hiddenDetail.body.error.code).toBe('COURSE_NOT_FOUND');

    // Invalid UUID returns 400 VALIDATION_ERROR
    const invalidIdRes = await request(app.getHttpServer())
      .get('/api/courses/not-a-uuid')
      .expect(400);
    expect(invalidIdRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('enforces Admin RBAC, course CRUD, capacity >= enrolledCount guard, and delete vs hide guard', async () => {
    const admin = await createAuthenticatedActor(app, prisma, {
      email: 'admin@pkstech.com.vn',
      fullName: 'Admin User',
      role: UserRole.ADMIN,
    });
    const student = await createAuthenticatedActor(app, prisma, {
      email: 'student@pkstech.com.vn',
      fullName: 'Student User',
      role: UserRole.STUDENT,
    });

    // Student blocked with 403 FORBIDDEN
    const forbiddenRes = await request(app.getHttpServer())
      .get('/api/admin/courses')
      .set('Authorization', `Bearer ${student.token}`)
      .expect(403);
    expect(forbiddenRes.body.error.code).toBe('FORBIDDEN');

    // Rejects client-supplied enrolledCount on POST
    await request(app.getHttpServer())
      .post('/api/admin/courses')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Mini-ERP Implementation',
        category: 'Mini-ERP',
        instructorName: 'ThS. Bảo',
        shortDescription: 'ERP basics',
        description: 'Complete ERP guide',
        tuitionFee: 3500000,
        capacity: 5,
        enrolledCount: 3,
      })
      .expect(400);

    // Admin creates a course
    const createRes = await request(app.getHttpServer())
      .post('/api/admin/courses')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Mini-ERP Implementation',
        category: 'Mini-ERP',
        instructorName: 'ThS. Bảo',
        shortDescription: 'ERP basics',
        description: 'Complete ERP guide',
        tuitionFee: 3500000,
        capacity: 5,
        status: CourseStatus.HIDDEN,
      })
      .expect(201);

    const courseId = createRes.body.data.id as string;
    expect(createRes.body.data.enrolledCount).toBe(0);
    expect(createRes.body.data.status).toBe(CourseStatus.HIDDEN);

    for (const field of ['tuitionFee', 'capacity']) {
      const invalid = await request(app.getHttpServer())
        .patch(`/api/admin/courses/${courseId}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ [field]: 2_147_483_648 })
        .expect(400);
      expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
      expect(invalid.body.error.details).toContainEqual(expect.objectContaining({ field }));
    }

    // Student is also blocked from admin categories
    await request(app.getHttpServer())
      .get('/api/admin/courses/categories')
      .set('Authorization', `Bearer ${student.token}`)
      .expect(403);

    // Admin categories include categories from HIDDEN courses
    const adminCatRes = await request(app.getHttpServer())
      .get('/api/admin/courses/categories')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(adminCatRes.body).toEqual({
      success: true,
      data: ['Mini-ERP'],
    });

    // Admin can view HIDDEN course via admin endpoints
    const adminList = await request(app.getHttpServer())
      .get('/api/admin/courses?status=HIDDEN')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(adminList.body.data).toHaveLength(1);

    const adminDetail = await request(app.getHttpServer())
      .get(`/api/admin/courses/${courseId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(adminDetail.body.data.id).toBe(courseId);

    // Simulate 3 active enrollments on the course
    await prisma.course.update({
      where: { id: courseId },
      data: { enrolledCount: 3, status: CourseStatus.PUBLISHED },
    });

    // Rejects reducing capacity below enrolledCount (3)
    const capErr = await request(app.getHttpServer())
      .patch(`/api/admin/courses/${courseId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ capacity: 2 })
      .expect(400);
    expect(capErr.body.error.code).toBe('CAPACITY_BELOW_ENROLLED');
    expect(capErr.body.error.details).toEqual({
      enrolledCount: 3,
      requestedCapacity: 2,
    });

    // Rejects hard delete when enrolledCount > 0
    const delErr = await request(app.getHttpServer())
      .delete(`/api/admin/courses/${courseId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(409);
    expect(delErr.body.error.code).toBe('COURSE_HAS_ENROLLMENTS');

    // Allows switching to HIDDEN instead
    const hideRes = await request(app.getHttpServer())
      .patch(`/api/admin/courses/${courseId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: CourseStatus.HIDDEN, capacity: 3 })
      .expect(200);
    expect(hideRes.body.data.status).toBe(CourseStatus.HIDDEN);
    expect(hideRes.body.data.isFull).toBe(true);

    // Allows hard delete when enrolledCount === 0
    const emptyCourse = await prisma.course.create({
      data: {
        title: 'Deletable Course',
        category: 'Co-op IT',
        instructorName: 'Teacher',
        shortDescription: 'Short',
        description: 'Long',
        tuitionFee: 1000000,
        capacity: 10,
        enrolledCount: 0,
        status: CourseStatus.HIDDEN,
      },
    });

    const delOk = await request(app.getHttpServer())
      .delete(`/api/admin/courses/${emptyCourse.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(delOk.body.success).toBe(true);
  });
});
