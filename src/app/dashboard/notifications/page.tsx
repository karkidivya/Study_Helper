import Link from 'next/link';
import { desc, eq, and, isNull } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { Bell, CheckCheck } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { SubmitButton } from '@/components/ui/submit-button';
import { PageHeader } from '@/components/dashboard/page-header';
import { getCurrentUser, requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { notifications } from '@/lib/db/schema';
import { timeAgo } from '@/lib/utils';

async function markAllRead() {
  'use server';
  const user = await getCurrentUser();
  if (!user) return;
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  revalidatePath('/dashboard', 'layout');
}

export default async function NotificationsPage() {
  const user = await requireUser('/dashboard/notifications');
  const items = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(100);
  const unread = items.filter((n) => !n.readAt).length;

  return (
    <>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : 'You’re all caught up.'}
        action={unread > 0 && (
          <form action={markAllRead}>
            <SubmitButton variant="outline" size="sm"><CheckCheck className="h-4 w-4" /> Mark all as read</SubmitButton>
          </form>
        )}
      />
      {items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" body="Offers, messages and payment updates will show up here." />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
          {items.map((n) => (
            <li key={n.id} className={n.readAt ? '' : 'bg-primary/[0.03]'}>
              <Link href={n.href ?? '#'} className="flex gap-4 px-5 py-4 hover:bg-secondary/40">
                <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.readAt ? 'bg-transparent' : 'bg-accent'}`} />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${n.readAt ? '' : 'font-semibold'}`}>{n.title}</p>
                  {n.body && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{n.body}</p>}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
