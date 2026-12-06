import Link from 'next/link';
import { aliasedTable, and, asc, desc, eq, getTableColumns, inArray, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { contracts, helperSubjects, requests, users } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { SubmitButton } from '@/components/ui/submit-button';
import { CONTRACT_STATUS, type ContractStatus } from '@/lib/constants';
import { cn, formatDate, formatPrice, timeLeft } from '@/lib/utils';
import { assignTutor, resolveDispute } from '../../actions';

const VIEWS: { key: string; label: string; statuses?: ContractStatus[] }[] = [
  { key: 'unassigned', label: 'Need a tutor', statuses: ['awaiting_tutor'] },
  { key: 'active', label: 'In progress', statuses: ['active', 'delivered', 'revision'] },
  { key: 'disputes', label: 'Disputes', statuses: ['disputed'] },
  { key: 'all', label: 'All' },
];

export default async function AdminContracts({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view = 'unassigned' } = await searchParams;
  const current = VIEWS.find((v) => v.key === view) ?? VIEWS[0];
  const student = aliasedTable(users, 'student');
  const rows = await db
    .select({ ...getTableColumns(contracts), title: requests.title, subjectId: requests.subjectId, preferredId: requests.preferredHelperId, studentName: student.name,
      tutorName: sql<string | null>`(select u.name from ${users} u where u.id = ${contracts.helperId})` })
    .from(contracts)
    .innerJoin(requests, eq(requests.id, contracts.requestId))
    .innerJoin(student, eq(student.id, contracts.studentId))
    .where(current.statuses ? inArray(contracts.status, current.statuses) : undefined)
    .orderBy(current.key === 'unassigned' ? asc(contracts.createdAt) : desc(contracts.updatedAt))
    .limit(200);

  // Tutors available for assignment, with their subjects and current workload.
  const tutors = await db
    .select({
      id: users.id,
      name: users.name,
      load: sql<number>`(select count(*) from ${contracts} c where c.helper_id = ${users.id} and c.status in ('active','delivered','revision'))::int`,
    })
    .from(users)
    .where(and(eq(users.role, 'helper'), eq(users.helperStatus, 'approved'), eq(users.isSuspended, false)))
    .orderBy(users.name);
  const links = tutors.length
    ? await db.select().from(helperSubjects).where(inArray(helperSubjects.helperId, tutors.map((t) => t.id)))
    : [];
  const teaches = (tutorId: string, subjectId: string | null) => !!subjectId && links.some((l) => l.helperId === tutorId && l.subjectId === subjectId);

  return (
    <>
      <h1 className="text-3xl">Engagements</h1>
      <p className="mt-1 text-muted-foreground">Assign a tutor once a price is agreed, and settle disputes.</p>
      <div className="mt-5 flex w-fit gap-1 rounded-lg border bg-card p-1">
        {VIEWS.map((v) => (
          <Link key={v.key} href={`/admin/contracts?view=${v.key}`} className={cn('rounded-md px-4 py-1.5 text-sm', current.key === v.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{v.label}</Link>
        ))}
      </div>
      <div className="mt-5 overflow-x-auto rounded-xl border bg-card shadow-soft">
        <table className="w-full text-sm">
          <thead className="border-b bg-secondary/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-4 py-3">Engagement</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Tutor</th></tr>
          </thead>
          <tbody className="divide-y">
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">Nothing here.</td></tr>}
            {rows.map(({ title, subjectId, preferredId, studentName, tutorName, ...c }) => {
              // Subject specialists first, then the least busy.
              const options = [...tutors].sort((a, b) => Number(teaches(b.id, subjectId)) - Number(teaches(a.id, subjectId)) || a.load - b.load);
              const canAssign = ['awaiting_tutor', 'active', 'revision', 'delivered'].includes(c.status);
              return (
                <tr key={c.id} id={c.id} className="align-top">
                  <td className="max-w-xs px-4 py-3">
                    <p className="font-mono text-xs text-muted-foreground">{c.number}</p>
                    <Link href={`/admin/requests/${c.requestId}`} className="block truncate font-medium hover:text-primary">{title}</Link>
                    <p className="text-xs text-muted-foreground">Agreed {formatDate(c.createdAt)} · due {formatDate(c.dueAt)} ({timeLeft(c.dueAt)})</p>
                    {c.disputeReason && <p className="mt-2 rounded bg-destructive/5 p-2 text-xs text-destructive">{c.disputeReason}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs">{studentName}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">{formatPrice(c.amount, c.currency)}</td>
                  <td className="px-4 py-3"><Badge tone={CONTRACT_STATUS[c.status].tone}>{CONTRACT_STATUS[c.status].label}</Badge></td>
                  <td className="min-w-56 px-4 py-3">
                    {tutorName && <p className="mb-2 text-xs">{tutorName}</p>}
                    {canAssign && (
                      <form action={assignTutor} className="flex gap-1.5">
                        <input type="hidden" name="id" value={c.id} />
                        <Select name="helperId" required defaultValue={c.helperId ?? preferredId ?? ''} className="h-8 py-0 text-xs">
                          <option value="" disabled>Choose a tutor…</option>
                          {options.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}{teaches(t.id, subjectId) ? ' ★' : ''}{t.id === preferredId ? ' (requested)' : ''} · {t.load} active
                            </option>
                          ))}
                        </Select>
                        <SubmitButton size="sm" className="h-8">{c.helperId ? 'Reassign' : 'Assign'}</SubmitButton>
                      </form>
                    )}
                    {c.status === 'disputed' && (
                      <div className="flex flex-col gap-1.5">
                        <form action={resolveDispute}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="outcome" value="complete" /><SubmitButton size="sm" variant="success" className="w-full">Mark complete</SubmitButton></form>
                        <form action={resolveDispute}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="outcome" value="cancel" /><SubmitButton size="sm" variant="destructive" className="w-full">Cancel job</SubmitButton></form>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">★ teaches this subject · “active” = jobs currently in progress</p>
    </>
  );
}
