import type { PrismaClient } from '@prisma/client';
import type { GeneratedUser } from './userGenerator.js';
import { hashPassword } from './auth.js';

export type BatchResult = {
  total: number;
  imported: number;
  notImported: number;
};

export async function importUsers(prisma: PrismaClient, records: GeneratedUser[]): Promise<BatchResult> {
  let imported = 0;
  const total = records.length;

  for (const record of records) {
    try {
      const existing = await prisma.user.findFirst({
        where: {
          OR: [{ email: record.email }, { username: record.username }],
        },
      });
      if (existing) {
        continue;
      }
      const passwordHash = await hashPassword(record.password);
      await prisma.user.create({
        data: {
          firstName: record.firstName,
          lastName: record.lastName,
          birthDate: new Date(record.birthDate),
          city: record.city,
          country: record.country,
          avatar: record.avatar || null,
          company: record.company || null,
          jobPosition: record.jobPosition || null,
          mobile: record.mobile || null,
          username: record.username,
          email: record.email,
          passwordHash,
          role: record.role as 'admin' | 'user',
        },
      });
      imported++;
    } catch {
      // skip duplicate or invalid row
    }
  }

  return {
    total,
    imported,
    notImported: total - imported,
  };
}
