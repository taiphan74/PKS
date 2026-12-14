import { PrismaService } from '../../src/prisma/prisma.service';

export async function resetTestDatabase(prisma: PrismaService): Promise<void> {
  const dbUrl = process.env.DATABASE_URL ?? '';
  if (!dbUrl.includes('pks_portal_test')) {
    throw new Error(`Refusing to reset non-test database: ${dbUrl}`);
  }

  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "enrollments", "courses", "users" RESTART IDENTITY CASCADE;',
  );
}
