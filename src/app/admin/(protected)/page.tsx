import Link from 'next/link';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts, requests, users } from '@/lib/db/schema';
import { formatPrice, timeAgo } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { CONTRACT_STATUS } from '@/lib/constants';

export default async function AdminHome() {
  const [[u], [r], [c], recent] = await Promise.all([
    db.select({
      students: sql<number>`count(*) filter (where ${users.role} = 'student')::int`,
      helpers: sql<number>`count(*) filter (where ${users.helperStatus} = 'approved')::int`,
      pending: sql<number>`count(*) filter (where ${users.helperStatus} = 'pending')::int`,
    }).from(users),
    db.select({
      open: sql<number>`count(*) filter (where ${requests.status} = 'open')::int`,
      total: sql<number>`count(*)::int`,
    }).from(requests),
    db.select({
      gmv: sql<number>`coalesce(sum(${contracts.total}) filter (where ${contracts.paymentStatus} = 'paid'), 0)::int`,
      fees: sql<number>`coalesce(sum(${contracts.serviceFee}) filter (where ${contracts.status} = 'completed'), 0)::int`,
      escrow: sql<number>`coalesce(sum(${contracts.amount}) filter (where ${contracts.status} in ('active','delivered','revision','disputed')), 0)::int`,
      owed: sql<number>`coalesce(sum(${contracts.amount}) filter (where ${contracts.status} = 'completed' and ${contracts.payoutStatus} = 'held'), 0)::int`,
      disputes: sql<number>`count(*) filter (where ${contracts.status} = 'disputed')::int`,
    }).from(contracts),
    db.select({ id: contracts.id, number: contracts.number, status: contracts.status, total: contracts.total, updatedAt: contracts.updatedAt, title: requests.title })
      .from(contracts).innerJoin(requests, eq(requests.id, contracts.requestId)).orderBy(desc(contracts.updatedAt)).limit(8),
  ]);

  const cards: [string, string, string?][] = [
    ['Paid volume (GMV)', formatPrice(c.gmv)],
    ['Fees earned', formatPrice(c.fees)],
    ['Held in escrow', formatPrice(c.escrow)],
    ['Payouts owed', formatPrice(c.owed), '/admin/contracts?view=payouts'],
    ['Students', String(u.students)],
    ['Verified helpers', String(u.helpers)],
    ['Helpers awaiting review', String(u.pending), '/admin/helpers'],
    ['Open requests', `${r.open} / ${r.total}`, '/admin/requests'],
  ];

  return (
    <>
      <h1 className="text-3xl">Overview</h1>
      {c.disputes > 0 && (
        <Link href="/admin/contracts?view=disputes" className="mt-4 block rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-3 text-sm font-medium text-destructive">
          {c.disputes} open dispute(s) need a decision →
        </Link>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([l, v, href]) => {
          const inner = (<><p className="text-sm text-muted-foreground">{l}</p><p className="mt-2 font-serif text-3xl text-primary">{v}</p></>);
          return href ? (
            <Link key={l} href={href} className="rounded-xl border bg-card p-5 shadow-soft hover:border-primary/30">{inner}</Link>
          ) : (
            <div key={l} className="rounded-xl border bg-card p-5 shadow-soft">{inner}</div>
          );
        })}
      </div>
      <section className="mt-8 overflow-hidden rounded-xl border bg-card shadow-soft">
        <h2 className="border-b px-5 py-3 font-sans text-sm font-semibold">Recent contract activity</h2>
        <ul className="divide-y text-sm">
          {recent.map((x) => (
            <li key={x.id} className="flex items-center gap-4 px-5 py-3">
              <span className="font-mono text-xs text-muted-foreground">{x.number}</span>
              <span className="min-w-0 flex-1 truncate">{x.title}</span>
              <Badge tone={CONTRACT_STATUS[x.status].tone}>{CONTRACT_STATUS[x.status].label}</Badge>
              <span className="w-24 text-right">{formatPrice(x.total)}</span>
              <span className="hidden w-28 text-right text-xs text-muted-foreground sm:block">{timeAgo(x.updatedAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
