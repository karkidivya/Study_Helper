import Link from 'next/link';
import { FileStack, PenSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/dashboard/page-header';
import { requireUser } from '@/lib/auth';
import { getStudentRequests } from '@/lib/dashboard-queries';
import { REQUEST_STATUS } from '@/lib/constants';
import { formatPrice, plural, timeAgo, timeLeft } from '@/lib/utils';
import { redirect } from 'next/navigation';

export default async function MyRequestsPage() {
  const user = await requireUser('/dashboard/requests');
  if (user.role !== 'student') redirect('/dashboard/offers');
  const reqs = await getStudentRequests(user.id);

  return (
    <>
      <PageHeader
        title="My requests"
        description="Everything you’ve posted, and the offers you’ve received."
        action={<Button asChild variant="accent"><Link href="/post"><PenSquare className="h-4 w-4" /> New request</Link></Button>}
      />
      {reqs.length === 0 ? (
        <EmptyState icon={FileStack} title="You haven’t posted anything yet" body="Describe what you’re stuck on and verified experts will send you offers." action={<Button asChild><Link href="/post">Post your first request</Link></Button>} />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
          <table className="w-full text-sm">
            <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">Request</th>
                <th className="hidden px-5 py-3 font-semibold md:table-cell">Budget</th>
                <th className="hidden px-5 py-3 font-semibold sm:table-cell">Offers</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {reqs.map((r) => {
                const s = REQUEST_STATUS[r.status];
                return (
                  <tr key={r.id} className="hover:bg-secondary/30">
                    <td className="max-w-0 px-5 py-4">
                      <Link href={`/requests/${r.id}`} className="block truncate font-medium hover:text-primary">{r.title}</Link>
                      <p className="text-xs text-muted-foreground">
                        {r.subjectName} · posted {timeAgo(r.createdAt)}
                        {r.status === 'open' && <> · {timeLeft(r.deadline)}</>}
                      </p>
                    </td>
                    <td className="hidden whitespace-nowrap px-5 py-4 md:table-cell">{formatPrice(r.budgetMin)}–{formatPrice(r.budgetMax).replace('Rs ', '')}</td>
                    <td className="hidden px-5 py-4 sm:table-cell">
                      {r.offerCount > 0 && r.status === 'open' ? <Badge tone="accent">{plural(r.offerCount, 'offer')}</Badge> : <span className="text-muted-foreground">{r.offerCount}</span>}
                    </td>
                    <td className="px-5 py-4"><Badge tone={s.tone}>{s.label}</Badge></td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <Link href={r.contractId ? `/dashboard/contracts/${r.contractId}` : `/requests/${r.id}#offers`} className="text-sm font-semibold text-primary hover:underline">
                        {r.contractId ? 'Workspace' : r.status === 'open' ? 'View offers' : 'View'}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
