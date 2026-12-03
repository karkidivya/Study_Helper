import Link from 'next/link';
import { aliasedTable, and, desc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts, requests, users } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { SubmitButton } from '@/components/ui/submit-button';
import { CONTRACT_STATUS } from '@/lib/constants';
import { cn, formatDate, formatPrice } from '@/lib/utils';
import { markPayoutReleased, resolveDispute } from '../../actions';

const VIEWS = [
  { key: 'disputes', label: 'Disputes' },
  { key: 'payouts', label: 'Payouts owed' },
  { key: 'all', label: 'All contracts' },
] as const;

export default async function AdminContracts({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view = 'disputes' } = await searchParams;
  const student = aliasedTable(users, 'student');
  const helper = aliasedTable(users, 'helper');
  const where =
    view === 'disputes' ? eq(contracts.status, 'disputed')
    : view === 'payouts' ? and(eq(contracts.status, 'completed'), eq(contracts.payoutStatus, 'held'))
    : undefined;
  const rows = await db
    .select({
      c: contracts,
      title: requests.title,
      studentName: student.name,
      helperName: helper.name,
      helperPhone: helper.phone,
    })
    .from(contracts)
    .innerJoin(requests, eq(requests.id, contracts.requestId))
    .innerJoin(student, eq(student.id, contracts.studentId))
    .innerJoin(helper, eq(helper.id, contracts.helperId))
    .where(where)
    .orderBy(desc(contracts.updatedAt))
    .limit(200);

  return (
    <>
      <h1 className="text-3xl">Contracts & payouts</h1>
      <div className="mt-5 flex w-fit gap-1 rounded-lg border bg-card p-1">
        {VIEWS.map((v) => (
          <Link key={v.key} href={`/admin/contracts?view=${v.key}`} className={cn('rounded-md px-4 py-1.5 text-sm', view === v.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{v.label}</Link>
        ))}
      </div>
      <div className="mt-5 overflow-x-auto rounded-xl border bg-card shadow-soft">
        <table className="w-full text-sm">
          <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-4 py-3">Contract</th><th className="px-4 py-3">Parties</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr>
          </thead>
          <tbody className="divide-y">
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">Nothing here.</td></tr>}
            {rows.map(({ c, title, studentName, helperName, helperPhone }) => (
              <tr key={c.id} className="align-top">
                <td className="max-w-xs px-4 py-3">
                  <p className="font-mono text-xs text-muted-foreground">{c.number}</p>
                  <p className="truncate font-medium">{title}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(c.createdAt)} · {c.paymentMethod ?? 'unpaid'} {c.paymentReference ? `· ${c.paymentReference}` : ''}</p>
                  {c.disputeReason && <p className="mt-2 rounded bg-destructive/5 p-2 text-xs text-destructive">{c.disputeReason}</p>}
                </td>
                <td className="px-4 py-3 text-xs"><p>S: {studentName}</p><p>H: {helperName}</p>{helperPhone && <p className="text-muted-foreground">Payout: {helperPhone}</p>}</td>
                <td className="whitespace-nowrap px-4 py-3"><p>{formatPrice(c.amount)}</p><p className="text-xs text-muted-foreground">+{formatPrice(c.serviceFee)} fee</p></td>
                <td className="px-4 py-3"><Badge tone={CONTRACT_STATUS[c.status].tone}>{CONTRACT_STATUS[c.status].label}</Badge><p className="mt-1 text-xs text-muted-foreground">payout: {c.payoutStatus}</p></td>
                <td className="px-4 py-3">
                  {c.status === 'disputed' ? (
                    <div className="flex flex-col gap-1.5">
                      <form action={resolveDispute}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="outcome" value="release" /><SubmitButton size="sm" variant="success" className="w-full">Release to helper</SubmitButton></form>
                      <form action={resolveDispute}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="outcome" value="refund" /><SubmitButton size="sm" variant="destructive" className="w-full">Refund student</SubmitButton></form>
                    </div>
                  ) : c.status === 'completed' && c.payoutStatus === 'held' ? (
                    <form action={markPayoutReleased}><input type="hidden" name="id" value={c.id} /><SubmitButton size="sm">Mark paid out</SubmitButton></form>
                  ) : <span className="text-xs text-muted-foreground">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
