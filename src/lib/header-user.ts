import 'server-only';
import { and, eq, isNull, sql } from 'drizzle-orm';
import type { HeaderUser } from '@/components/site/header';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { notifications } from '@/lib/db/schema';

export async function getHeaderUser(): Promise<HeaderUser> {
  const user = await getCurrentUser();
  if (!user) return null;
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  return { name: user.name, role: user.role, avatarUrl: user.avatarUrl, unread: n };
}
