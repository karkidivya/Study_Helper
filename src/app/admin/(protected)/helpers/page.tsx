import { desc, eq, inArray } from 'drizzle-orm';
import { BadgeCheck } from 'lucide-react';
import { db } from '@/lib/db';
import { helperSubjects, subjects, users } from '@/lib/db/schema';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { SubmitButton } from '@/components/ui/submit-button';
import { formatPrice, timeAgo } from '@/lib/utils';
import { setHelperStatus } from '../../actions';

export default async function VerificationPage() {
  const pending = await db.select().from(users).where(eq(users.helperStatus, 'pending')).orderBy(desc(users.updatedAt));
  const links = pending.length
    ? await db.select({ helperId: helperSubjects.helperId, name: subjects.name }).from(helperSubjects)
        .innerJoin(subjects, eq(subjects.id, helperSubjects.subjectId)).where(inArray(helperSubjects.helperId, pending.map((p) => p.id)))
    : [];

  return (
    <>
      <h1 className="text-3xl">Helper verification</h1>
      <p className="mt-1 text-muted-foreground">Review each profile: qualifications, subject fit and bio quality.</p>
      <div className="mt-6 space-y-4">
        {pending.length === 0 && <EmptyState icon={BadgeCheck} title="Queue is empty" body="No helpers are waiting for review." />}
        {pending.map((h) => (
          <article key={h.id} className="rounded-xl border bg-card p-6 shadow-soft">
            <div className="flex flex-wrap items-start gap-4">
              <Avatar name={h.name} src={h.avatarUrl} size={52} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{h.name} <span className="font-normal text-muted-foreground">· {h.email}</span></p>
                <p className="text-sm">{h.headline}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {h.education} · {h.yearsExperience ?? 0} yrs · {h.hourlyRate ? formatPrice(h.hourlyRate) + '/hr' : 'no rate'} · payout {h.phone ?? '—'} · submitted {timeAgo(h.updatedAt)}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {links.filter((l) => l.helperId === h.id).map((l) => <span key={l.name} className="rounded bg-secondary px-2 py-0.5 text-xs">{l.name}</span>)}
                </div>
              </div>
              <div className="flex gap-2">
                <form action={setHelperStatus}><input type="hidden" name="id" value={h.id} /><input type="hidden" name="status" value="rejected" /><SubmitButton variant="outline" size="sm">Request changes</SubmitButton></form>
                <form action={setHelperStatus}><input type="hidden" name="id" value={h.id} /><input type="hidden" name="status" value="approved" /><SubmitButton variant="success" size="sm">Approve</SubmitButton></form>
              </div>
            </div>
            <p className="mt-4 whitespace-pre-line rounded-lg bg-secondary/50 p-4 text-sm leading-relaxed">{h.bio}</p>
          </article>
        ))}
      </div>
    </>
  );
}
