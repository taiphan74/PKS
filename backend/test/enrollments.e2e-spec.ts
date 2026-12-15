import { INestApplication } from '@nestjs/common';
import { CourseStatus, EnrollmentStatus, UserRole } from '@prisma/client';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createAuthenticatedActor } from './helpers/auth-fixtures';
import { resetTestDatabase } from './helpers/db-reset';
import { createTestApp } from './helpers/test-app';

describe('Enrollments & Concurrency (e2e)', () => {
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

  it('allows Student to enroll in a PUBLISHED course and blocks duplicate, FULL, HIDDEN, and non-existent courses', async () => {
    const student = await createAuthenticatedActor(app, prisma, {
      email: 'student1@pkstech.com.vn',
      fullName: 'Nguyen Van An',
      role: UserRole.STUDENT,
    });

    const openCourse = await prisma.course.create({
      data: {
        title: 'NestJS API Design',
        category: 'Co-op IT',
        instructorName: 'ThS. Khoa',
        shortDescription: 'API architecture',
        description: 'Detailed API syllabus',
        tuitionFee: 3000000,
        capacity: 2,
        enrolledCount: 0,
        status: CourseStatus.PUBLISHED,
      },
    });

    const fullCourse = await prisma.course.create({
      data: {
        title: 'Full MOS Course',
        category: 'Tin học MOS',
        instructorName: 'Cô Lan',
        shortDescription: 'MOS',
        description: 'MOS full',
        tuitionFee: 1500000,
        capacity: 1,
        enrolledCount: 1,
        status: CourseStatus.PUBLISHED,
      },
    });

    const hiddenCourse = await prisma.course.create({
      data: {
        title: 'Hidden ERP Course',
        category: 'Mini-ERP',
        instructorName: 'ThS. Bảo',
        shortDescription: 'Hidden',
        description: 'Hidden details',
        tuitionFee: 2500000,
        capacity: 10,
        enrolledCount: 0,
        status: CourseStatus.HIDDEN,
      },
    });

    // Successful enrollment -> 201
    const enrollRes = await request(app.getHttpServer())
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ courseId: openCourse.id })
      .expect(201);

    expect(enrollRes.body.success).toBe(true);
    expect(enrollRes.body.data).toMatchObject({
      id: expect.any(String),
      userId: student.id,
      courseId: openCourse.id,
      status: EnrollmentStatus.CONFIRMED,
      enrolledDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      course: {
        id: openCourse.id,
        enrolledCount: 1,
        availableSeats: 1,
        isFull: false,
        availabilityStatus: 'AVAILABLE',
      },
    });

    // Duplicate enrollment -> 409 ALREADY_ENROLLED
    const dupRes = await request(app.getHttpServer())
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ courseId: openCourse.id })
      .expect(409);
    expect(dupRes.body.error.code).toBe('ALREADY_ENROLLED');

    // Full course -> 409 COURSE_FULL
    const fullRes = await request(app.getHttpServer())
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ courseId: fullCourse.id })
      .expect(409);
    expect(fullRes.body.error.code).toBe('COURSE_FULL');

    // Hidden course -> 409 COURSE_NOT_AVAILABLE
    const hiddenRes = await request(app.getHttpServer())
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ courseId: hiddenCourse.id })
      .expect(409);
    expect(hiddenRes.body.error.code).toBe('COURSE_NOT_AVAILABLE');

    // Non-existent course -> 404 COURSE_NOT_FOUND
    const missingRes = await request(app.getHttpServer())
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ courseId: '01950000-0000-7000-8000-999999999999' })
      .expect(404);
    expect(missingRes.body.error.code).toBe('COURSE_NOT_FOUND');
  });

  it('enforces RBAC on enrollment endpoints, isolates Student My Courses, preserves HIDDEN course history, and formats dates in Asia/Ho_Chi_Minh', async () => {
    const admin = await createAuthenticatedActor(app, prisma, {
      email: 'admin@pkstech.com.vn',
      fullName: 'Admin PKS',
      role: UserRole.ADMIN,
    });
    const studentA = await createAuthenticatedActor(app, prisma, {
      email: 'studenta@pkstech.com.vn',
      fullName: 'Student A',
      role: UserRole.STUDENT,
    });
    const studentB = await createAuthenticatedActor(app, prisma, {
      email: 'studentb@pkstech.com.vn',
      fullName: 'Student B',
      role: UserRole.STUDENT,
    });

    const course = await prisma.course.create({
      data: {
        title: 'Midnight Timezone Course',
        category: 'Web & SEO',
        instructorName: 'Anh Nam',
        shortDescription: 'Timezone check',
        description: 'Full description',
        tuitionFee: 2000000,
        capacity: 10,
        enrolledCount: 0,
        status: CourseStatus.PUBLISHED,
      },
    });

    // Admin blocked on Student enrollment endpoints -> 403 FORBIDDEN
    const adminEnrollErr = await request(app.getHttpServer())
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ courseId: course.id })
      .expect(403);
    expect(adminEnrollErr.body.error.code).toBe('FORBIDDEN');

    const adminMyErr = await request(app.getHttpServer())
      .get('/api/enrollments/my')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(403);
    expect(adminMyErr.body.error.code).toBe('FORBIDDEN');

    // Student A enrolls
    const enrollRes = await request(app.getHttpServer())
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${studentA.token}`)
      .send({ courseId: course.id })
      .expect(201);

    // Set enrolledAt to 2026-12-14T18:30:00.000Z (01:30 AM on 2026-12-15 in Asia/Ho_Chi_Minh)
    await prisma.enrollment.update({
      where: { id: enrollRes.body.data.id },
      data: { enrolledAt: new Date('2026-12-14T18:30:00.000Z') },
    });

    // Admin hides the course afterward
    await request(app.getHttpServer())
      .patch(`/api/admin/courses/${course.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: CourseStatus.HIDDEN })
      .expect(200);

    // Student A still sees the enrollment with Vietnam date 2026-12-15
    const myCoursesA = await request(app.getHttpServer())
      .get('/api/enrollments/my')
      .set('Authorization', `Bearer ${studentA.token}`)
      .expect(200);

    expect(myCoursesA.body.success).toBe(true);
    expect(myCoursesA.body.data).toHaveLength(1);
    expect(myCoursesA.body.data[0]).toMatchObject({
      courseId: course.id,
      enrolledDate: '2026-12-15',
      status: EnrollmentStatus.CONFIRMED,
      course: {
        id: course.id,
        title: 'Midnight Timezone Course',
        status: CourseStatus.HIDDEN,
      },
    });
    expect(myCoursesA.body.meta).toEqual({
      page: 1,
      limit: 10,
      totalItems: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });

    // Student B sees 0 enrollments (strict isolation)
    const myCoursesB = await request(app.getHttpServer())
      .get('/api/enrollments/my')
      .set('Authorization', `Bearer ${studentB.token}`)
      .expect(200);
    expect(myCoursesB.body.data).toEqual([]);
    expect(myCoursesB.body.meta.totalItems).toBe(0);

    // Admin views paginated course enrollment roster
    const rosterRes = await request(app.getHttpServer())
      .get(`/api/admin/courses/${course.id}/enrollments`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);

    expect(rosterRes.body.success).toBe(true);
    expect(rosterRes.body.data).toHaveLength(1);
    expect(rosterRes.body.data[0]).toMatchObject({
      enrolledDate: '2026-12-15',
      status: EnrollmentStatus.CONFIRMED,
      student: {
        id: studentA.id,
        fullName: 'Student A',
        email: 'studenta@pkstech.com.vn',
      },
      course: {
        id: course.id,
        title: 'Midnight Timezone Course',
      },
    });
  });

  it('keeps capacity and enrollment rows consistent during a concurrent capacity reduction', async () => {
    const actor = (name: string, role: UserRole) =>
      createAuthenticatedActor(app, prisma, { email: `${name}@example.com`, fullName: name, role });
    const admin = await actor('admin', UserRole.ADMIN);
    const first = await actor('first', UserRole.STUDENT);
    const second = await actor('second', UserRole.STUDENT);
    const { id } = await prisma.course.create({
      data: {
        title: 'Capacity race', category: 'IT', instructorName: 'Instructor',
        shortDescription: 'Concurrent requests', description: 'Capacity test',
        tuitionFee: 0, capacity: 2, status: CourseStatus.PUBLISHED,
      },
    });
    const enroll = (token: string) => request(app.getHttpServer())
      .post('/api/enrollments')
      .set('Authorization', `Bearer ${token}`)
      .send({ courseId: id });
    await enroll(first.token).expect(201);

    const [update, enrollment] = await Promise.all([
      request(app.getHttpServer())
        .patch(`/api/admin/courses/${id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ capacity: 1 }),
      enroll(second.token),
    ]);

    if (update.status === 200) {
      expect(enrollment.status).toBe(409);
      expect(enrollment.body.error.code).toBe('COURSE_FULL');
    } else {
      expect(update.status).toBe(400);
      expect(update.body.error.code).toBe('CAPACITY_BELOW_ENROLLED');
      expect(enrollment.status).toBe(201);
    }

    const count = await prisma.enrollment.count({ where: { courseId: id } });
    expect(count).toBe(update.status === 200 ? 1 : 2);
    const course = await prisma.course.findUniqueOrThrow({ where: { id } });
    expect(course).toMatchObject({ capacity: count, enrolledCount: count });
  });

  it('serializes concurrent last-seat enrollments so exactly one succeeds (201), one gets 409 COURSE_FULL, and enrollment rows match enrolledCount', async () => {
    const admin = await createAuthenticatedActor(app, prisma, {
      email: 'admin@pkstech.com.vn',
      fullName: 'Admin PKS',
      role: UserRole.ADMIN,
    });
    const student1 = await createAuthenticatedActor(app, prisma, {
      email: 'race1@pkstech.com.vn',
      fullName: 'Race Student 1',
      role: UserRole.STUDENT,
    });
    const student2 = await createAuthenticatedActor(app, prisma, {
      email: 'race2@pkstech.com.vn',
      fullName: 'Race Student 2',
      role: UserRole.STUDENT,
    });

    // Course with capacity 1 and 0 enrolled (exact 1 last seat available)
    const lastSeatCourse = await prisma.course.create({
      data: {
        title: 'Last Seat Concurrency Course',
        category: 'Co-op IT',
        instructorName: 'ThS. Khoa',
        shortDescription: 'Concurrency test',
        description: 'Testing SELECT FOR UPDATE',
        tuitionFee: 4000000,
        capacity: 1,
        enrolledCount: 0,
        status: CourseStatus.PUBLISHED,
      },
    });

    const [res1, res2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/enrollments')
        .set('Authorization', `Bearer ${student1.token}`)
        .send({ courseId: lastSeatCourse.id }),
      request(app.getHttpServer())
        .post('/api/enrollments')
        .set('Authorization', `Bearer ${student2.token}`)
        .send({ courseId: lastSeatCourse.id }),
    ]);

    const responses = [res1, res2];
    const statuses = responses.map((r) => r.status).sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const failedResponse = responses.find((r) => r.status === 409);
    expect(failedResponse?.body).toEqual({
      success: false,
      error: {
        code: 'COURSE_FULL',
        message: expect.any(String),
        details: null,
      },
    });

    // Verify via Admin detail & roster endpoints that enrolledCount === 1 and roster has 1 row
    const courseDetailRes = await request(app.getHttpServer())
      .get(`/api/admin/courses/${lastSeatCourse.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(courseDetailRes.body.data).toMatchObject({
      capacity: 1,
      enrolledCount: 1,
      availableSeats: 0,
      isFull: true,
      availabilityStatus: 'FULL',
    });

    const rosterRes = await request(app.getHttpServer())
      .get(`/api/admin/courses/${lastSeatCourse.id}/enrollments`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);
    expect(rosterRes.body.meta.totalItems).toBe(1);
    expect(rosterRes.body.data).toHaveLength(1);
  });
});
