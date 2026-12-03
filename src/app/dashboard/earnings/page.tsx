import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Info, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/dashboard/page-header';
import { requireUser } from '@/lib/auth';
import { getHelperEarnings } from '@/lib/dashboard-queries';
import { formatDate, formatPrice } from '@/lib/utils';

export default async function EarningsPage() {
  const user = await requireUser('/dashboard/earnings');
  if (user.role !== 'helper') redirect('/dashboard');
  const e = await getHelperEarnings(user.id);
  const max = Math.max(1, ...e.monthly.map((m) => m.total));

  return (
    <>
      <PageHeader title="Earnings" description="What you’ve earned, what’s on its way, and what’s held in escrow." />
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Paid out', e.released, 'Transferred to your wallet'],
          ['Awaiting payout', e.pendingPayout, 'Approved — paid within 2 working days'],
          ['In escrow', e.inEscrow, 'Released when students approve'],
        ].map(([l, v, h]) => (
          <div key={l as string} className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-sm text-muted-foreground">{l}</p>
            <p className="mt-2 font-serif text-3xl text-primary">{formatPrice(v as number)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{h}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-xl border bg-card p-6 shadow-soft">
        <h2 className="font-sans text-sm font-semibold">Last 6 months</h2>
        {e.monthly.length ? (
          <div className="mt-6 flex h-48 items-end gap-4" role="img" aria-label="Monthly earnings chart">
            {e.monthly.map((m) => (
              <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-xs font-semibold">{formatPrice(m.total)}</span>
                <div className="w-full max-w-14 rounded-t-md bg-primary/85 transition-all hover:bg-primary" style={{ height: `${Math.max(4, (m.total / max) * 140)}px` }} />
                <span className="text-xs text-muted-foreground">{m.month}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">Complete your first job to see your earnings trend.</p>
        )}
      </section>

      <section className="mt-6 overflow-hidden rounded-xl border bg-card shadow-soft">
        <h2 className="border-b px-5 py-3 font-sans text-sm font-semibold">Completed jobs</h2>
        {e.history.length ? (
          <ul className="divide-y">
            {e.history.map((h) => (
              <li key={h.id}>
                <Link href={`/dashboard/contracts/${h.id}`} className="flex items-center gap-4 px-5 py-3.5 text-sm hover:bg-secondary/40">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{h.title}</p>
                    <p className="text-xs text-muted-foreground">{h.number} · {h.completedAt ? formatDate(h.completedAt) : ''}</p>
                  </div>
                  <Badge tone={h.payoutStatus === 'released' ? 'success' : 'accent'}>{h.payoutStatus === 'released' ? 'Paid out' : 'Processing'}</Badge>
                  <span className="w-24 text-right font-semibold">{formatPrice(h.amount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5"><EmptyState icon={Wallet} title="No completed jobs yet" /></div>
        )}
      </section>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Info className="h-3.5 w-3.5" /> Payouts go to the eSewa/Khalti number on your profile. You keep 100% of your offer price — the service fee is paid by the student.
      </p>
    </>
  );
}
