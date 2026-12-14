import { INestApplication } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as request from 'supertest';
import { PrismaService } from '../../src/prisma/prisma.service';

export interface AuthActor {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  token: string;
}

export async function createAuthenticatedActor(
  app: INestApplication,
  prisma: PrismaService,
  params: {
    email: string;
    fullName: string;
    password?: string;
    role: UserRole;
  },
): Promise<AuthActor> {
  const password = params.password ?? 'Password@123';
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      fullName: params.fullName,
      email: params.email.trim().toLowerCase(),
      passwordHash,
      role: params.role,
    },
  });

  const loginRes = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: user.email, password })
    .expect(200);

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    token: loginRes.body.data.accessToken as string,
  };
}
