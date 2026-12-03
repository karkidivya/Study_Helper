import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { requests, users } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { SubmitButton } from '@/components/ui/submit-button';
import { REQUEST_STATUS } from '@/lib/constants';
import { formatPrice, timeAgo } from '@/lib/utils';
import { adminCancelRequest } from '../../actions';

export default async function AdminRequests() {
  const rows = await db
    .select({ r: requests, student: users.name })
    .from(requests)
    .innerJoin(users, eq(users.id, requests.studentId))
    .orderBy(desc(requests.createdAt))
    .limit(200);
  return (
    <>
      <h1 className="text-3xl">Requests</h1>
      <p className="mt-1 text-muted-foreground">Remove requests that break the Academic Integrity Policy.</p>
      <ul className="mt-6 divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
        {rows.map(({ r, student }) => (
          <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5 text-sm">
            <div className="min-w-0 flex-1">
              <Link href={`/requests/${r.id}`} target="_blank" className="block truncate font-medium hover:text-primary">{r.title}</Link>
              <p className="text-xs text-muted-foreground">{student} · {timeAgo(r.createdAt)} · {formatPrice(r.budgetMin)}–{formatPrice(r.budgetMax)} · {r.offerCount} offers</p>
            </div>
            <Badge tone={REQUEST_STATUS[r.status].tone}>{REQUEST_STATUS[r.status].label}</Badge>
            {r.status === 'open' && (
              <form action={adminCancelRequest}><input type="hidden" name="id" value={r.id} /><SubmitButton size="sm" variant="outline" className="text-destructive">Remove</SubmitButton></form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
