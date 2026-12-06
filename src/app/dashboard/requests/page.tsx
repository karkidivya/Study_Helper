import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FileStack, PenSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/dashboard/page-header';
import { requireUser } from '@/lib/auth';
import { getStudentRequests } from '@/lib/dashboard-queries';
import { NEGOTIATING, REQUEST_STATUS } from '@/lib/constants';
import { formatPrice, timeAgo, timeLeft } from '@/lib/utils';

export default async function MyRequestsPage() {
  const user = await requireUser('/dashboard/requests');
  if (user.role !== 'student') redirect('/dashboard/contracts');
  const reqs = await getStudentRequests(user.id);

  return (
    <>
      <PageHeader
        title="My requests"
        description="Everything you’ve asked us for, and where each price negotiation stands."
        action={<Button asChild variant="accent"><Link href="/post"><PenSquare className="h-4 w-4" /> New request</Link></Button>}
      />
      {reqs.length === 0 ? (
        <EmptyState icon={FileStack} title="No requests yet" body="Tell us what you’re stuck on and we’ll send you a quote." action={<Button asChild><Link href="/post">Get a quote</Link></Button>} />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
          <table className="w-full text-sm">
            <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">Request</th>
                <th className="hidden px-5 py-3 font-semibold md:table-cell">Price</th>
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
                      <Link href={`/dashboard/requests/${r.id}`} className="block truncate font-medium hover:text-primary">{r.title}</Link>
                      <p className="text-xs text-muted-foreground">
                        {r.subjectName} · submitted {timeAgo(r.createdAt)}
                        {NEGOTIATING.includes(r.status) && <> · {timeLeft(r.deadline)}</>}
                      </p>
                    </td>
                    <td className="hidden whitespace-nowrap px-5 py-4 md:table-cell">
                      {r.agreedAmount ? <b>{formatPrice(r.agreedAmount, r.currency)}</b> : <span className="text-muted-foreground">You offered {formatPrice(r.offerAmount, r.currency)}</span>}
                    </td>
                    <td className="px-5 py-4"><Badge tone={s.tone}>{s.label}</Badge></td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <Link href={r.contractId ? `/dashboard/contracts/${r.contractId}` : `/dashboard/requests/${r.id}`} className="text-sm font-semibold text-primary hover:underline">
                        {r.contractId ? 'Workspace' : r.status === 'quoted' ? 'Review quote' : 'View'}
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
