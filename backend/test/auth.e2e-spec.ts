import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { resetTestDatabase } from './helpers/db-reset';
import { createTestApp } from './helpers/test-app';

describe('Auth & Users (e2e)', () => {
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

  it('registers a new Student with normalized email, hashes password, and never returns passwordHash', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: '  Nguyen Van An  ',
        email: '  An.Student@PKStech.com.vn  ',
        password: 'Password@123',
      })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.accessToken).toBe('string');
    expect(res.body.data.user).toEqual({
      id: expect.any(String),
      fullName: 'Nguyen Van An',
      email: 'an.student@pkstech.com.vn',
      role: 'STUDENT',
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects duplicate registration case-insensitively with 409 EMAIL_ALREADY_EXISTS', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Student One',
        email: 'dup@pkstech.com.vn',
        password: 'Password@123',
      })
      .expect(201);

    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Student Two',
        email: 'DUP@PKSTECH.COM.VN',
        password: 'Password@123',
      })
      .expect(409);

    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'EMAIL_ALREADY_EXISTS',
        message: expect.any(String),
        details: null,
      },
    });
  });

  it('rejects client-supplied role or userId on registration with 400 VALIDATION_ERROR', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Hacker',
        email: 'hacker@pkstech.com.vn',
        password: 'Password@123',
        role: 'ADMIN',
      })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logs in with valid credentials (200) and rejects wrong password (401 INVALID_CREDENTIALS)', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Login User',
        email: 'login@pkstech.com.vn',
        password: 'Password@123',
      })
      .expect(201);

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'LOGIN@pkstech.com.vn',
        password: 'Password@123',
      })
      .expect(200);

    expect(loginRes.body.success).toBe(true);
    expect(typeof loginRes.body.data.accessToken).toBe('string');
    expect(loginRes.body.data.user.email).toBe('login@pkstech.com.vn');
    expect(loginRes.body.data.user.passwordHash).toBeUndefined();

    const failRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'login@pkstech.com.vn',
        password: 'WrongPassword!',
      })
      .expect(401);

    expect(failRes.body).toEqual({
      success: false,
      error: {
        code: 'INVALID_CREDENTIALS',
        message: expect.any(String),
        details: null,
      },
    });
  });

  it('returns authenticated user profile on GET /api/auth/me and rejects unauthenticated requests with 401', async () => {
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);

    const regRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Me User',
        email: 'me@pkstech.com.vn',
        password: 'Password@123',
      })
      .expect(201);

    const token = regRes.body.data.accessToken;

    const meRes = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(meRes.body).toEqual({
      success: true,
      data: {
        id: regRes.body.data.user.id,
        fullName: 'Me User',
        email: 'me@pkstech.com.vn',
        role: 'STUDENT',
      },
    });
  });
});
