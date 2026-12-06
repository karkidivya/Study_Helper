import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { ArrowLeft, FileText } from 'lucide-react';
import { db } from '@/lib/db';
import { contracts, requests, subjects, users } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { getQuotes } from '@/lib/dashboard-queries';
import { HELP_TYPES, LEVELS, MAX_COUNTERS, MAX_PRICE, MIN_PRICE, NEGOTIATING, QUOTE_STATUS, REQUEST_STATUS } from '@/lib/constants';
import { cn, formatDate, formatPrice, plural, timeAgo, timeLeft } from '@/lib/utils';
import { acceptCounter, declineRequest, sendQuote } from '../../../actions';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function AdminRequestPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [row] = await db
    .select({ r: requests, student: users.name, email: users.email, country: users.country, tz: users.timezone, institution: users.institution, subject: subjects.name })
    .from(requests)
    .innerJoin(users, eq(users.id, requests.studentId))
    .leftJoin(subjects, eq(subjects.id, requests.subjectId))
    .where(eq(requests.id, id));
  if (!row) notFound();
  const { r } = row;
  const [history, [contract], [preferred]] = await Promise.all([
    getQuotes(r.id),
    db.select({ id: contracts.id, number: contracts.number }).from(contracts).where(eq(contracts.requestId, r.id)),
    r.preferredHelperId ? db.select({ name: users.name }).from(users).where(eq(users.id, r.preferredHelperId)) : Promise.resolve([]),
  ]);
  const open = history.find((q) => q.status === 'pending');
  const lastTeam = [...history].reverse().find((q) => q.author === 'team');
  const negotiating = NEGOTIATING.includes(r.status);
  const daysToDeadline = daysUntil(r.deadline);

  return (
    <div className="space-y-5">
      <Link href="/admin/requests" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Requests</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-3xl">{r.title}</h1>
        <Badge tone={REQUEST_STATUS[r.status].tone}>{REQUEST_STATUS[r.status].label}</Badge>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <article className="rounded-xl border bg-card p-6 shadow-soft">
            <div className="flex flex-wrap gap-2">
              {row.subject && <Badge tone="primary">{row.subject}</Badge>}
              <Badge>{LEVELS[r.level]}</Badge>
              <Badge tone="muted">{HELP_TYPES[r.helpType].label}</Badge>
            </div>
            <p className="mt-4 whitespace-pre-line leading-relaxed">{r.description}</p>
            {r.attachments.length > 0 && (
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {r.attachments.map((a) => (
                  <li key={a.url}><a href={a.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-secondary"><FileText className="h-4 w-4 text-primary" /> <span className="truncate">{a.name}</span></a></li>
                ))}
              </ul>
            )}
            <dl className="mt-6 grid gap-3 border-t pt-5 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Student</dt><dd>{row.student} · {row.email}</dd></div>
              <div><dt className="text-muted-foreground">Where</dt><dd>{[row.institution, row.country].filter(Boolean).join(', ') || '—'}{row.tz ? ` · ${row.tz}` : ''}</dd></div>
              <div><dt className="text-muted-foreground">Student’s offer</dt><dd>{formatPrice(r.offerAmount, r.currency)}</dd></div>
              <div><dt className="text-muted-foreground">Deadline</dt><dd>{formatDate(r.deadline, true, row.tz)} ({timeLeft(r.deadline)})</dd></div>
              {preferred && <div><dt className="text-muted-foreground">Asked for</dt><dd>{preferred.name}</dd></div>}
              <div><dt className="text-muted-foreground">Submitted</dt><dd>{timeAgo(r.createdAt)}</dd></div>
            </dl>
          </article>

          <section className="rounded-xl border bg-card p-6 shadow-soft">
            <h2 className="text-xl">Negotiation <span className="text-sm text-muted-foreground">· {r.counterCount}/{MAX_COUNTERS} counter-offers used</span></h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No quote sent yet.</p>
            ) : (
              <ol className="mt-4 space-y-2">
                {history.map((q) => (
                  <li key={q.id} className={cn('rounded-lg border px-4 py-3 text-sm', q.author === 'student' && 'bg-primary/[0.04]', q.status === 'pending' && 'ring-2 ring-accent/50')}>
                    <div className="flex flex-wrap items-center gap-3">
                      <b>{q.author === 'team' ? 'Our quote' : q.id === history[0]?.id ? 'Student’s offer' : 'Student counter'}</b>
                      <span className="font-serif text-lg text-primary">{formatPrice(q.amount, r.currency)}</span>
                      <span className="text-xs text-muted-foreground">{plural(q.turnaroundDays, 'day')} · {timeAgo(q.createdAt)}</span>
                      <Badge tone={QUOTE_STATUS[q.status].tone} className="ml-auto">{QUOTE_STATUS[q.status].label}</Badge>
                    </div>
                    {q.note && <p className="mt-1.5 whitespace-pre-line text-muted-foreground">{q.note}</p>}
                  </li>
                ))}
              </ol>
            )}
            {r.status === 'declined' && r.declineReason && <p className="mt-4 rounded-lg bg-destructive/5 p-3 text-sm text-destructive">Declined: {r.declineReason}</p>}
            {contract && <p className="mt-4 text-sm">Engagement <Link href={`/admin/contracts?view=all#${contract.id}`} className="font-mono text-primary underline">{contract.number}</Link> created.</p>}
          </section>
        </div>

        {negotiating && (
          <aside className="h-fit space-y-4">
            {open?.author === 'student' && (
              <div className="rounded-xl border-2 border-accent/40 bg-accent/[0.06] p-5">
                <p className="font-semibold">Student offered {formatPrice(open.amount, r.currency)}</p>
                <p className="mt-1 text-sm text-muted-foreground">Accept to agree the price and open the engagement, or reply with a new quote below.</p>
                <form action={acceptCounter} className="mt-3">
                  <input type="hidden" name="quoteId" value={open.id} />
                  <SubmitButton variant="success" className="w-full">Accept {formatPrice(open.amount, r.currency)}</SubmitButton>
                </form>
              </div>
            )}

            <form action={sendQuote} className="space-y-3 rounded-xl border bg-card p-5 shadow-soft">
              <input type="hidden" name="requestId" value={r.id} />
              <p className="font-semibold">{r.status === 'submitted' ? 'Or reply with our quote' : r.status === 'countered' ? 'Reply with a new quote' : 'Revise our quote'}</p>
              {error === 'min' && <p className="text-xs text-destructive">Below the minimum of {formatPrice(MIN_PRICE[r.currency] * 100, r.currency)}.</p>}
              {error === 'max' && <p className="text-xs text-destructive">Above the maximum of {formatPrice(MAX_PRICE[r.currency] * 100, r.currency)}.</p>}
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold">Price ({r.currency})
                  <Input name="amount" type="number" step="0.01" min={MIN_PRICE[r.currency]} max={MAX_PRICE[r.currency]} required className="mt-1" defaultValue={lastTeam ? lastTeam.amount / 100 : r.offerAmount / 100} />
                </label>
                <label className="text-xs font-semibold">Turnaround (days)
                  <Input name="turnaroundDays" type="number" min={1} max={60} required className="mt-1" defaultValue={lastTeam?.turnaroundDays ?? Math.min(daysToDeadline, 7)} />
                </label>
              </div>
              <label className="block text-xs font-semibold">Note to the student
                <Textarea name="note" rows={4} className="mt-1" placeholder="What’s included and how we’ll approach it." />
              </label>
              <SubmitButton className="w-full">Send quote</SubmitButton>
            </form>

            <form action={declineRequest} className="space-y-2 rounded-xl border bg-card p-5 shadow-soft">
              <input type="hidden" name="id" value={r.id} />
              <p className="font-semibold text-destructive">Decline request</p>
              <Textarea name="reason" rows={3} required minLength={10} placeholder="Shown to the student, e.g. “This asks us to complete assessed work, which our Academic Integrity Policy doesn’t allow.”" />
              <SubmitButton variant="outline" size="sm" className="text-destructive">Decline</SubmitButton>
            </form>
          </aside>
        )}
      </div>
    </div>
  );
}

function daysUntil(date: Date) {
  return Math.max(1, Math.floor((date.getTime() - Date.now()) / 86_400_000));
}
