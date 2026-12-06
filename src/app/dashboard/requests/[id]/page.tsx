import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { ArrowLeft, CalendarClock, Clock, FileText, Hourglass, Users, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { AcceptQuoteButton, CancelRequestButton, CounterOfferForm, FlagToast } from '@/components/site/quote-actions';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { contracts, requests, subjects, users } from '@/lib/db/schema';
import { getQuotes } from '@/lib/dashboard-queries';
import { HELP_TYPES, LEVELS, MAX_COUNTERS, NEGOTIATING, QUOTE_STATUS, REQUEST_STATUS } from '@/lib/constants';
import { APP_NAME, cn, formatDate, formatPrice, isWithinHours, plural, timeAgo, timeLeft } from '@/lib/utils';

export const metadata: Metadata = { title: 'Your request' };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> };

export default async function StudentRequestPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { posted } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`/dashboard/requests/${id}`);

  const [row] = await db
    .select({ r: requests, subjectName: subjects.name, preferredName: users.name })
    .from(requests)
    .leftJoin(subjects, eq(subjects.id, requests.subjectId))
    .leftJoin(users, eq(users.id, requests.preferredHelperId))
    .where(eq(requests.id, id));
  if (!row || row.r.studentId !== user.id) notFound();
  const { r } = row;

  const [history, [contract]] = await Promise.all([
    getQuotes(r.id),
    db.select({ id: contracts.id }).from(contracts).where(eq(contracts.requestId, r.id)),
  ]);
  const open = history.find((q) => q.status === 'pending');
  const status = REQUEST_STATUS[r.status];
  const countersLeft = MAX_COUNTERS - r.counterCount;
  const tz = user.timezone;

  return (
    <div className="space-y-5">
      <FlagToast show={posted === '1'} message="Request received! We’ll send you a quote shortly." />
      <Link href="/dashboard/requests" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> My requests
      </Link>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {/* Negotiation */}
          <section className="rounded-xl border bg-card p-6 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl">Price</h2>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>

            {r.status === 'submitted' && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-dashed p-5">
                <Hourglass className="mt-0.5 h-5 w-5 text-accent" />
                <div>
                  <p className="font-semibold">Your offer is with our team</p>
                  <p className="text-sm text-muted-foreground">We’ll accept it or reply with a quote of our own, usually within a few hours. We’ll notify you either way.</p>
                </div>
              </div>
            )}
            {r.status === 'declined' && (
              <div className="mt-5 rounded-xl border border-destructive/25 bg-destructive/5 p-5 text-sm">
                <p className="font-semibold text-destructive">We can’t take on this request</p>
                {r.declineReason && <p className="mt-1 text-foreground/80">{r.declineReason}</p>}
                <p className="mt-3 text-muted-foreground">See our <Link href="/integrity" className="underline underline-offset-2">Academic Integrity Policy</Link> for what we can help with.</p>
              </div>
            )}

            {history.length > 0 && (
              <ol className="mt-5 space-y-3">
                {history.map((q) => {
                  const team = q.author === 'team';
                  const qs = QUOTE_STATUS[q.status];
                  return (
                    <li key={q.id} className={cn('flex gap-3', !team && 'flex-row-reverse')}>
                      {team ? (
                        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{APP_NAME[0]}</span>
                      ) : (
                        <Avatar name={user.name} src={user.avatarUrl} size={32} className="mt-0.5" />
                      )}
                      <div className={cn('max-w-[85%] rounded-2xl px-4 py-3', team ? 'rounded-tl-sm bg-secondary' : 'rounded-tr-sm bg-primary/[0.06] ring-1 ring-primary/15', q.status === 'pending' && 'ring-2 ring-accent/50')}>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{team ? 'Our quote' : q.id === history[0]?.id ? 'Your offer' : 'Your counter-offer'}</p>
                          <Badge tone={qs.tone}>{qs.label}</Badge>
                        </div>
                        <p className="mt-1 font-serif text-3xl text-primary">{formatPrice(q.amount, r.currency)}</p>
                        <p className="text-xs text-muted-foreground">Turnaround {plural(q.turnaroundDays, 'day')} · {timeAgo(q.createdAt)}</p>
                        {q.note && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{q.note}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {r.status === 'quoted' && open?.author === 'team' && (
              <div className="mt-6 flex flex-wrap items-start gap-3 border-t pt-5">
                <AcceptQuoteButton quoteId={open.id} price={formatPrice(open.amount, r.currency)} />
                {countersLeft > 0 ? (
                  <CounterOfferForm requestId={r.id} currency={r.currency} countersLeft={countersLeft} />
                ) : (
                  <p className="text-sm text-muted-foreground">This is our final quote — you’ve used all {MAX_COUNTERS} counter-offers.</p>
                )}
              </div>
            )}
            {r.status === 'countered' && (
              <p className="mt-5 flex items-center gap-2 border-t pt-5 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" /> We’ve received your counter-offer and will reply shortly.
              </p>
            )}
            {contract && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/[0.05] p-4">
                <p className="text-sm"><b>Price agreed{r.agreedAmount ? ` at ${formatPrice(r.agreedAmount, r.currency)}` : ''}.</b> Your workspace is open.</p>
                <Button asChild size="sm"><Link href={`/dashboard/contracts/${contract.id}`}>Open workspace</Link></Button>
              </div>
            )}
          </section>

          {/* The request itself */}
          <article className="rounded-xl border bg-card p-6 shadow-soft">
            <div className="flex flex-wrap items-center gap-2">
              {row.subjectName && <Badge tone="primary">{row.subjectName}</Badge>}
              <Badge>{LEVELS[r.level]}</Badge>
              <Badge tone="muted">{HELP_TYPES[r.helpType].label}</Badge>
            </div>
            <h1 className="mt-4 text-2xl sm:text-3xl">{r.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Submitted {timeAgo(r.createdAt)}</p>
            <p className="mt-5 whitespace-pre-line leading-relaxed text-foreground/90">{r.description}</p>
            {r.attachments.length > 0 && (
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                {r.attachments.map((a) => (
                  <li key={a.url}>
                    <a href={a.url} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm hover:border-primary/30 hover:bg-secondary/50">
                      <FileText className="h-4 w-4 text-primary" /> <span className="truncate">{a.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>

        <aside className="h-fit space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Details</p>
            <dl className="mt-3 space-y-2.5 text-sm">
              <Row icon={Wallet} label="Your offer" value={formatPrice(r.offerAmount, r.currency)} />
              <Row icon={CalendarClock} label="Deadline" value={formatDate(r.deadline, true, tz)} />
              {NEGOTIATING.includes(r.status) && (
                <Row icon={Clock} label="Time left" value={timeLeft(r.deadline)} tone={isWithinHours(r.deadline, 48) ? 'text-destructive' : undefined} />
              )}
              {row.preferredName && <Row icon={Users} label="Preferred tutor" value={row.preferredName} />}
            </dl>
          </div>
          {NEGOTIATING.includes(r.status) && (
            <div className="rounded-xl border bg-card p-5 shadow-soft">
              <p className="text-sm text-muted-foreground">Changed your mind? Nothing is owed until you accept a price.</p>
              <div className="mt-3"><CancelRequestButton requestId={r.id} /></div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value, tone }: { icon: typeof Clock; label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-muted-foreground"><Icon className="h-3.5 w-3.5" /> {label}</dt>
      <dd className={cn('text-right', tone)}>{value}</dd>
    </div>
  );
}
