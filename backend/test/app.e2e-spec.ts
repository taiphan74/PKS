import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { validateEnv } from '../src/config/env.validation';
import { createTestApp, loadTestEnv } from './helpers/test-app';

describe('Health, Config & Error Envelope (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/health returns service readiness in canonical success envelope', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(typeof res.body.data.timestamp).toBe('string');
  });

  it('returns canonical 404 error envelope on unknown routes', async () => {
    const res = await request(app.getHttpServer()).get('/api/does-not-exist').expect(404);

    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: expect.any(String),
        details: null,
      },
    });
  });

  it('rejects missing or placeholder JWT_SECRET during startup validation', () => {
    loadTestEnv();
    const baseEnv = { ...process.env };

    expect(() =>
      validateEnv({
        ...baseEnv,
        JWT_SECRET: 'replace_with_a_random_secret',
      }),
    ).toThrow();

    expect(() =>
      validateEnv({
        ...baseEnv,
        JWT_SECRET: '',
      }),
    ).toThrow();
  });
});
