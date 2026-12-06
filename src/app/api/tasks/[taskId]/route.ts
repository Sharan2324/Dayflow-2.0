import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/current-user';
import { taskCompletionSchema, taskUpdateSchema } from '@/lib/validation/task';

export const runtime = 'nodejs';

type Context = { params: Promise<{ taskId: string }> };

function failure(error: unknown) {
  console.error('Task API request failed:', error);
  return NextResponse.json({ error: 'Task service is unavailable. Check the database configuration and migrations.' }, { status: 503 });
}

async function readJson(request: Request) {
  try { return { value: await request.json(), error: null }; }
  catch { return { value: null, error: NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }) }; }
}

export async function PATCH(request: Request, context: Context) {
  const body = await readJson(request);
  if (body.error) return body.error;
  const completion = taskCompletionSchema.safeParse(body.value);
  const update = taskUpdateSchema.safeParse(body.value);
    if (!completion.success && !update.success) {
    return NextResponse.json({ error: 'Invalid task update.', issues: update.error.flatten() }, { status: 400 });
  }

  try {
    const [{ taskId }, user] = await Promise.all([context.params, getCurrentUser()]);
    const existing = await prisma.task.findFirst({ where: { id: taskId, userId: user.id, deletedAt: null } });
    if (!existing) return NextResponse.json({ error: 'Task not found.' }, { status: 404 });

    if (completion.success) {
      const completed = completion.data.action === 'COMPLETED';
      if ((existing.status === 'COMPLETED') === completed) return NextResponse.json({ task: existing });
      const task = await prisma.$transaction(async (tx) => {
        const updated = await tx.task.update({
          where: { id_userId: { id: taskId, userId: user.id } },
          data: { status: completed ? 'COMPLETED' : 'PENDING', completedAt: completed ? new Date() : null },
        });
        await tx.taskCompletion.create({ data: { userId: user.id, taskId, action: completion.data.action } });
        return updated;
      });
      return NextResponse.json({ task });
    }

    if (!update.success) return NextResponse.json({ error: 'Invalid task update.', issues: update.error.flatten() }, { status: 400 });
    const data = update.data;
    const task = await prisma.$transaction(async (tx) => {
      const updated = await tx.task.update({
        where: { id_userId: { id: taskId, userId: user.id } },
        data: {
          ...data,
          ...(data.deadline !== undefined ? { deadline: data.deadline ? new Date(data.deadline) : null } : {}),
        },
      });
      await tx.taskActivity.create({ data: { userId: user.id, taskId, action: 'TASK_UPDATED' } });
      return updated;
    });
    return NextResponse.json({ task });
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const [{ taskId }, user] = await Promise.all([context.params, getCurrentUser()]);
    const existing = await prisma.task.findFirst({ where: { id: taskId, userId: user.id, deletedAt: null } });
    if (!existing) return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
    await prisma.$transaction(async (tx) => {
      await tx.task.update({ where: { id_userId: { id: taskId, userId: user.id } }, data: { deletedAt: new Date() } });
      await tx.taskActivity.create({ data: { userId: user.id, taskId, action: 'TASK_DELETED' } });
    });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return failure(error);
  }
}
