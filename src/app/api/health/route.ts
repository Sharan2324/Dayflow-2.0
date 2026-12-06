import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  const databaseConfigured = Boolean(process.env.DATABASE_URL);
  let databaseConnected = false;
  if (databaseConfigured) {
    try {
      const { prisma } = await import('@/lib/prisma');
      await prisma.$queryRaw`SELECT 1`;
      databaseConnected = true;
    } catch {
      databaseConnected = false;
    }
  }

  return NextResponse.json({
    ok: databaseConnected,
    service: 'DayFlow',
    databaseConfigured,
    databaseConnected,
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
    timestamp: new Date().toISOString(),
  }, { status: databaseConnected ? 200 : 503 });
}
