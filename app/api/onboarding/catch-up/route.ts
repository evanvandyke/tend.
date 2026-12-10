import { format, startOfDay } from 'date-fns';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { getEnabledModules } from '@/lib/db/queries';
import { users, userTasks } from '@/lib/db/schema';
import { getAllModules, getRecentlyClosedTasks } from '@/lib/modules';

const selectionSchema = z.object({
  items: z.array(z.object({ moduleSlug: z.string(), taskSlug: z.string() })).max(100),
});

async function getGroups(userId: string) {
  const today = startOfDay(new Date());
  const enabled = new Set(await getEnabledModules(userId));

  return getAllModules().flatMap((mod) => {
    if (!enabled.has(mod.slug)) return [];
    const tasks = getRecentlyClosedTasks(today, mod.tasks).map(({ task, closedOn }) => ({
      taskSlug: task.slug,
      title: task.title,
      content: task.content,
      closedOn: format(closedOn, 'yyyy-MM-dd'),
    }));

    return tasks.length ? [{ moduleSlug: mod.slug, moduleName: mod.name, tasks }] : [];
  });
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    return Response.json({ groups: await getGroups(session.user.id) });
  } catch (error) {
    console.error('GET /api/onboarding/catch-up failed:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

function alreadyComplete() {
  return Response.json({ error: 'Onboarding already complete' }, { status: 409 });
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const userState = db.select({ complete: users.onboardingComplete }).from(users).where(eq(users.id, userId));
    const [user] = await userState;
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.complete) return alreadyComplete();

    const parsed = selectionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: 'Invalid request' }, { status: 400 });
    if (!parsed.data.items.length) return Response.json({ created: 0 }, { status: 201 });

    const groups = await getGroups(userId);
    const selected = new Map<string, string>();
    for (const { moduleSlug, taskSlug } of parsed.data.items) {
      const group = groups.find((group) => group.moduleSlug === moduleSlug);
      const task = group?.tasks.find((task) => task.taskSlug === taskSlug);
      if (!task) return Response.json({ error: 'Task is no longer eligible' }, { status: 400 });
      selected.set(task.title, task.content);
    }

    const values = Array.from(selected, ([title, content]) => sql`(${title}, ${content})`);
    // Neon executes the batch in one transaction. Lock before checking titles so a
    // concurrent submit sees the first insert, and finalizing setup cannot race it.
    const [[lockedUser], result] = await db.batch([
      userState.for('update'),
      db.execute(sql`
        INSERT INTO ${userTasks} (user_id, kind, title, content)
        SELECT ${users.id}, 'seasonal', candidate.title, candidate.content
        FROM ${users} CROSS JOIN (VALUES ${sql.join(values, sql`, `)}) AS candidate(title, content)
        WHERE ${users.id} = ${userId} AND ${users.onboardingComplete} IS NOT TRUE
          AND NOT EXISTS (
            SELECT 1 FROM ${userTasks}
            WHERE ${userTasks.userId} = ${users.id} AND ${userTasks.status} = 'active'
              AND ${userTasks.title} = candidate.title
          )
      `),
    ]);
    if (lockedUser?.complete) return alreadyComplete();
    return Response.json({ created: result.rowCount }, { status: 201 });
  } catch (error) {
    console.error('POST /api/onboarding/catch-up failed:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
