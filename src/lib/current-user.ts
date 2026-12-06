import 'server-only';
import { prisma } from './prisma';

/** Resolve the seeded local account; callers must use this for user-scoped queries. */
export async function getCurrentUser() {
  const email = process.env.DAYFLOW_USER_EMAIL ?? 'local@dayflow.invalid';
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error('DayFlow local user is not seeded. Run `npm run db:seed`.');
  return user;
}
