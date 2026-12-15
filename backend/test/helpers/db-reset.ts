import { PrismaService } from '../../src/prisma/prisma.service';

export async function resetTestDatabase(prisma: PrismaService): Promise<void> {
  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl || process.env.NODE_ENV !== 'test' || process.env.DATABASE_URL !== testUrl) {
    throw new Error('Refusing to reset a database outside the test environment');
  }

  const [db] = await prisma.$queryRaw<Array<{ name: string }>>`SELECT current_database() AS name`;
  if (db?.name !== 'pks_portal_test') {
    throw new Error('Refusing to reset a non-test database');
  }

  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "enrollments", "courses", "users" RESTART IDENTITY CASCADE;',
  );
}
