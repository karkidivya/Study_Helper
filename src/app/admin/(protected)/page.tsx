import Link from 'next/link';
import { desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts, requests, subjects, users } from '@/lib/db/schema';
import { formatPrice, timeAgo } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { CONTRACT_STATUS, REQUEST_STATUS } from '@/lib/constants';

export default async function AdminHome() {
  const [[u], [r], [c], byCurrency, recent, waiting] = await Promise.all([
    db.select({
      students: sql<number>`count(*) filter (where ${users.role} = 'student')::int`,
      tutors: sql<number>`count(*) filter (where ${users.role} = 'helper' and ${users.helperStatus} = 'approved')::int`,
    }).from(users),
    db.select({
      toQuote: sql<number>`count(*) filter (where ${requests.status} = 'submitted')::int`,
      countered: sql<number>`count(*) filter (where ${requests.status} = 'countered')::int`,
      awaitingStudent: sql<number>`count(*) filter (where ${requests.status} = 'quoted')::int`,
      decided: sql<number>`count(*) filter (where ${requests.status} in ('agreed','completed','declined','cancelled'))::int`,
      agreed: sql<number>`count(*) filter (where ${requests.status} in ('agreed','completed'))::int`,
    }).from(requests),
    db.select({
      unassigned: sql<number>`count(*) filter (where ${contracts.status} = 'awaiting_tutor')::int`,
      active: sql<number>`count(*) filter (where ${contracts.status} in ('active','delivered','revision'))::int`,
      disputes: sql<number>`count(*) filter (where ${contracts.status} = 'disputed')::int`,
    }).from(contracts),
    // Agreed value per currency (never summed across currencies).
    db.select({ currency: contracts.currency, total: sql<number>`sum(${contracts.amount})::float8`, n: sql<number>`count(*)::int` })
      .from(contracts).where(sql`${contracts.status} <> 'cancelled'`).groupBy(contracts.currency).orderBy(contracts.currency),
    db.select({ id: contracts.id, number: contracts.number, status: contracts.status, amount: contracts.amount, currency: contracts.currency, updatedAt: contracts.updatedAt, title: requests.title })
      .from(contracts).innerJoin(requests, eq(requests.id, contracts.requestId)).orderBy(desc(contracts.updatedAt)).limit(8),
    // Newest requests that are waiting on us.
    db.select({ id: requests.id, title: requests.title, status: requests.status, offerAmount: requests.offerAmount, currency: requests.currency, updatedAt: requests.updatedAt, student: users.name, subject: subjects.name })
      .from(requests).innerJoin(users, eq(users.id, requests.studentId)).leftJoin(subjects, eq(subjects.id, requests.subjectId))
      .where(inArray(requests.status, ['submitted', 'countered'])).orderBy(desc(requests.updatedAt)).limit(6),
  ]);

  const winRate = r.decided ? Math.round((r.agreed / r.decided) * 100) : 0;
  const cards: [string, string, string?][] = [
    ['Requests to quote', String(r.toQuote), '/admin/requests?view=todo'],
    ['Counter-offers to answer', String(r.countered), '/admin/requests?view=todo'],
    ['Awaiting student reply', String(r.awaitingStudent), '/admin/requests?view=quoted'],
    ['Quote acceptance rate', `${winRate}%`],
    ['Need a tutor', String(c.unassigned), '/admin/contracts?view=unassigned'],
    ['In progress', String(c.active), '/admin/contracts?view=active'],
    ['Students', String(u.students), '/admin/users'],
    ['Listed tutors', String(u.tutors), '/admin/tutors'],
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
        <div className="flex items-center justify-between border-b px-5 py-3">
          <h2 className="font-sans text-sm font-semibold">Latest requests needing a reply</h2>
          <Link href="/admin/requests?view=todo" className="text-sm font-semibold text-primary hover:underline">All requests →</Link>
        </div>
        {waiting.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">You’re all caught up.</p>
        ) : (
          <ul className="divide-y text-sm">
            {waiting.map((x) => (
              <li key={x.id}>
                <Link href={`/admin/requests/${x.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-secondary/40">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{x.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{x.student} · {x.subject ?? '—'} · offered {formatPrice(x.offerAmount, x.currency)}</span>
                  </span>
                  <Badge tone={REQUEST_STATUS[x.status].tone}>{REQUEST_STATUS[x.status].label}</Badge>
                  <span className="hidden w-28 text-right text-xs text-muted-foreground sm:block">{timeAgo(x.updatedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 rounded-xl border bg-card p-5 shadow-soft">
        <h2 className="font-sans text-sm font-semibold">Agreed value by currency</h2>
        {byCurrency.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No agreed prices yet.</p>
        ) : (
          <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
            {byCurrency.map((x) => (
              <div key={x.currency}>
                <dt className="text-xs text-muted-foreground">{x.currency} · {x.n} jobs</dt>
                <dd className="font-serif text-2xl text-primary">{formatPrice(x.total, x.currency)}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="mt-8 overflow-hidden rounded-xl border bg-card shadow-soft">
        <h2 className="border-b px-5 py-3 font-sans text-sm font-semibold">Recent engagement activity</h2>
        <ul className="divide-y text-sm">
          {recent.map((x) => (
            <li key={x.id} className="flex items-center gap-4 px-5 py-3">
              <span className="font-mono text-xs text-muted-foreground">{x.number}</span>
              <span className="min-w-0 flex-1 truncate">{x.title}</span>
              <Badge tone={CONTRACT_STATUS[x.status].tone}>{CONTRACT_STATUS[x.status].label}</Badge>
              <span className="w-24 text-right">{formatPrice(x.amount, x.currency)}</span>
              <span className="hidden w-28 text-right text-xs text-muted-foreground sm:block">{timeAgo(x.updatedAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
