import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { seedRecurringEvents, seedRoutineTemplates, type SeedRoutineClient } from './seed-routines';

export { routineSeeds, seedRecurringEvents, seedRoutineTemplates } from './seed-routines';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required to seed DayFlow.');
  const url = new URL(connectionString);
  const prisma = new PrismaClient({
    adapter: new PrismaMariaDb({
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: url.pathname.replace(/^\//, ''),
    }),
  });

  try {
    const email = process.env.DAYFLOW_USER_EMAIL ?? 'local@dayflow.invalid';
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name: 'My DayFlow', timezone: 'Asia/Kolkata' },
    });
    await prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        weekendStyle: 'RELAXED',
        taskPrioritization: 'BALANCED',
        schedulingMode: 'SUGGEST',
        bedtimeMode: 'FLEXIBLE',
      },
    });
    await prisma.holidayRule.upsert({
      where: { userId_ruleType: { userId: user.id, ruleType: 'THIRD_SATURDAY' } },
      update: {},
      create: { userId: user.id, name: 'Third Saturday college holiday', ruleType: 'THIRD_SATURDAY', timezone: 'Asia/Kolkata' },
    });

    await seedRoutineTemplates(prisma as unknown as SeedRoutineClient, user.id);
    await seedRecurringEvents(prisma as unknown as SeedRoutineClient, user.id);
    console.log('DayFlow local user and routines are ready.');
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error: unknown) => {
    console.error('DayFlow seed failed.', error);
    process.exitCode = 1;
  });
}
