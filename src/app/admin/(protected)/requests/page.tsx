import Link from 'next/link';
import { desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { requests, subjects, users } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { REQUEST_STATUS, type RequestStatus } from '@/lib/constants';
import { cn, formatPrice, timeAgo, timeLeft } from '@/lib/utils';

const VIEWS: { key: string; label: string; statuses: RequestStatus[] }[] = [
  { key: 'todo', label: 'Needs a reply', statuses: ['submitted', 'countered'] },
  { key: 'quoted', label: 'Waiting on student', statuses: ['quoted'] },
  { key: 'closed', label: 'Agreed & closed', statuses: ['agreed', 'completed', 'declined', 'cancelled'] },
];

/** Submitted in the last 24 hours and not yet answered. */
function isNew(r: { status: RequestStatus; createdAt: Date }) {
  return r.status === 'submitted' && Date.now() - r.createdAt.getTime() < 86_400_000;
}

export default async function AdminRequests({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view = 'todo' } = await searchParams;
  const current = VIEWS.find((v) => v.key === view) ?? VIEWS[0];
  const rows = await db
    .select({ r: requests, student: users.name, country: users.country, subject: subjects.name })
    .from(requests)
    .innerJoin(users, eq(users.id, requests.studentId))
    .leftJoin(subjects, eq(subjects.id, requests.subjectId))
    .where(inArray(requests.status, current.statuses))
    // Newest activity first, so a request that was just submitted is at the top.
    .orderBy(desc(requests.updatedAt))
    .limit(200);

  return (
    <>
      <h1 className="text-3xl">Requests & quotes</h1>
      <p className="mt-1 text-muted-foreground">Quote new requests, answer counter-offers, and decline anything that breaks the Academic Integrity Policy.</p>
      <div className="mt-5 flex w-fit gap-1 rounded-lg border bg-card p-1">
        {VIEWS.map((v) => (
          <Link key={v.key} href={`/admin/requests?view=${v.key}`} className={cn('rounded-md px-4 py-1.5 text-sm', current.key === v.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{v.label}</Link>
        ))}
      </div>
      <ul className="mt-5 divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
        {rows.length === 0 && <li className="px-5 py-10 text-center text-sm text-muted-foreground">Nothing here.</li>}
        {rows.map(({ r, student, country, subject }) => (
          <li key={r.id}>
            <Link href={`/admin/requests/${r.id}`} className="flex flex-wrap items-center gap-4 px-5 py-3.5 text-sm hover:bg-secondary/40">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  <span className="truncate">{r.title}</span>
                  {isNew(r) && <Badge tone="accent">New</Badge>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {student}{country ? ` (${country})` : ''} · {subject ?? '—'} · offered {formatPrice(r.offerAmount, r.currency)} · deadline {timeLeft(r.deadline)} · updated {timeAgo(r.updatedAt)}
                </p>
              </div>
              <Badge tone={REQUEST_STATUS[r.status].tone}>{REQUEST_STATUS[r.status].label}</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
