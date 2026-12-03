import type { Metadata } from 'next';
import { eq } from 'drizzle-orm';
import { Header } from '@/components/site/header';
import { Sidebar } from '@/components/dashboard/sidebar';
import { getHeaderUser } from '@/lib/header-user';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser('/dashboard');
  const headerUser = await getHeaderUser();
  // Track activity for "last seen" (cheap, fire-and-forget semantics).
  await db.update(users).set({ lastSeenAt: new Date() }).where(eq(users.id, user.id));
  return (
    <div className="min-h-screen bg-secondary/30">
      <Header user={headerUser} />
      <div className="container grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
        <Sidebar role={user.role} unread={headerUser?.unread ?? 0} />
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
