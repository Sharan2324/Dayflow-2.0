import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/current-user';
import { taskInputSchema } from '@/lib/validation/task';

export const runtime = 'nodejs';

function failure(error: unknown) {
  console.error('Task API request failed:', error);
  return NextResponse.json({ error: 'Task service is unavailable. Check the database configuration and migrations.' }, { status: 503 });
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    const tasks = await prisma.task.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: [{ status: 'asc' }, { deadline: 'asc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json({ tasks });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }
  const parsed = taskInputSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid task.', issues: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const user = await getCurrentUser();
    const task = await prisma.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          userId: user.id,
          title: parsed.data.title,
          description: parsed.data.description,
          category: parsed.data.category,
          priority: parsed.data.priority,
          estimatedMinutes: parsed.data.estimatedMinutes,
          deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : null,
        },
      });
      await tx.taskActivity.create({ data: { userId: user.id, taskId: created.id, action: 'TASK_CREATED' } });
      return created;
    });
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}
