import { redirect } from 'next/navigation';
import { eq, inArray, sql } from 'drizzle-orm';
import { LogOut } from 'lucide-react';
import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { contracts, inquiries, requests } from '@/lib/db/schema';
import { Logo } from '@/components/site/logo';
import { adminLogout } from '../actions';
import { AdminNav } from './admin-nav';

export const metadata = { title: 'Admin', robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect('/admin/login');
  const count = sql<number>`count(*)::int`;
  // Badges = things waiting on the team: requests to quote / counter-offers to answer,
  // engagements without a tutor or in dispute, and unread inquiries.
  const [[toQuote], [toStaff], [inbox]] = await Promise.all([
    db.select({ n: count }).from(requests).where(inArray(requests.status, ['submitted', 'countered'])),
    db.select({ n: count }).from(contracts).where(inArray(contracts.status, ['awaiting_tutor', 'disputed'])),
    db.select({ n: count }).from(inquiries).where(eq(inquiries.isResolved, false)),
  ]);
  return (
    <div className="grid min-h-screen lg:grid-cols-[240px_1fr]">
      <aside className="flex flex-col bg-primary p-5 text-primary-foreground lg:sticky lg:top-0 lg:h-screen">
        <Logo light />
        <p className="mb-6 mt-1 pl-[46px] text-xs uppercase tracking-widest text-white/50">Admin</p>
        <AdminNav badges={{ '/admin/requests': toQuote.n, '/admin/contracts': toStaff.n, '/admin/inquiries': inbox.n }} />
        <form action={adminLogout} className="mt-auto pt-6">
          <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white"><LogOut className="h-4 w-4" /> Sign out</button>
        </form>
      </aside>
      <main className="min-w-0 bg-secondary/30 p-6 lg:p-10">{children}</main>
    </div>
  );
}
