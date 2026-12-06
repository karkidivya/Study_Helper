import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, asc, eq, isNull, like } from 'drizzle-orm';
import { ArrowLeft, BadgeCheck, CalendarClock, Check, FileText, PackageCheck, UserRoundSearch, Wallet } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Stars } from '@/components/ui/stars';
import { FlagToast } from '@/components/site/quote-actions';
import { AutoRefresh, Composer, DisputeButton, ReviewForm, ScrollToBottom, StudentDeliveryActions } from '@/components/dashboard/workspace-client';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { contracts, messages, notifications, requests, reviews, users } from '@/lib/db/schema';
import { CONTRACT_STATUS, HELP_TYPES, LEVELS, MAX_REVISIONS } from '@/lib/constants';
import { cn, formatDate, formatPrice, timeAgo, timeLeft } from '@/lib/utils';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ agreed?: string }> };

export default async function WorkspacePage({ params, searchParams }: Props) {
  const { id } = await params;
  const { agreed } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`/dashboard/contracts/${id}`);

  const [c] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!c || (c.studentId !== user.id && c.helperId !== user.id)) notFound();
  const isStudent = c.studentId === user.id;
  const otherId = isStudent ? c.helperId : c.studentId;

  const [[req], [other], thread, [review]] = await Promise.all([
    db.select().from(requests).where(eq(requests.id, c.requestId)),
    otherId
      ? db.select({ name: users.name, avatarUrl: users.avatarUrl, lastSeenAt: users.lastSeenAt }).from(users).where(eq(users.id, otherId))
      : Promise.resolve([] as { name: string; avatarUrl: string | null; lastSeenAt: Date | null }[]),
    db
      .select({
        id: messages.id,
        kind: messages.kind,
        body: messages.body,
        attachments: messages.attachments,
        createdAt: messages.createdAt,
        senderId: messages.senderId,
        senderName: users.name,
        senderAvatar: users.avatarUrl,
      })
      .from(messages)
      .leftJoin(users, eq(users.id, messages.senderId))
      .where(eq(messages.contractId, c.id))
      .orderBy(asc(messages.createdAt)),
    db.select().from(reviews).where(eq(reviews.contractId, c.id)),
  ]);

  // Opening the workspace marks its notifications as read.
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt), like(notifications.href, `/dashboard/contracts/${c.id}%`)));

  const status = CONTRACT_STATUS[c.status];
  const open = !['completed', 'cancelled'].includes(c.status);
  const tz = user.timezone;
  const steps = [
    { label: 'Price agreed', done: true, at: c.createdAt },
    { label: 'Tutor assigned', done: !!c.helperId, at: c.assignedAt },
    { label: 'Work shared', done: !!c.deliveredAt, at: c.deliveredAt },
    { label: 'Completed', done: c.status === 'completed', at: c.completedAt },
  ];

  return (
    <div className="space-y-5">
      <AutoRefresh />
      <FlagToast show={agreed === '1'} message="Price agreed! We’re assigning your tutor now." />
      <Link href="/dashboard/contracts" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> {isStudent ? 'My sessions' : 'My jobs'}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{c.number}</span>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl">{req.title}</h1>
        </div>
        {isStudent && (
          <Link href={`/dashboard/requests/${req.id}`} className="text-sm font-semibold text-primary hover:underline">View request & quotes</Link>
        )}
      </header>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        {/* Thread */}
        <section className="flex min-h-[560px] flex-col overflow-hidden rounded-xl border bg-card shadow-soft">
          <div className="flex items-center gap-3 border-b px-5 py-3">
            {other ? (
              <>
                <Avatar name={other.name} src={other.avatarUrl} size={36} />
                <div className="flex-1">
                  <p className="flex items-center gap-1 text-sm font-semibold">
                    {other.name} {isStudent && <BadgeCheck className="h-3.5 w-3.5 text-primary" />}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isStudent ? 'Your tutor' : 'Student'}
                    {other.lastSeenAt && ` · active ${timeAgo(other.lastSeenAt)}`}
                  </p>
                </div>
              </>
            ) : (
              <>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent"><UserRoundSearch className="h-5 w-5" /></span>
                <div className="flex-1">
                  <p className="text-sm font-semibold">Assigning your tutor…</p>
                  <p className="text-xs text-muted-foreground">You can already share notes and files — your tutor will see everything here.</p>
                </div>
              </>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-secondary/25 px-5 py-6" style={{ maxHeight: 620 }}>
            {thread.map((m) => {
              if (m.kind === 'system') {
                return (
                  <p key={m.id} className="mx-auto max-w-md rounded-full bg-card px-4 py-1.5 text-center text-xs text-muted-foreground shadow-sm ring-1 ring-border">
                    {m.body}
                  </p>
                );
              }
              const mine = m.senderId === user.id;
              const delivery = m.kind === 'delivery';
              return (
                <div key={m.id} className={cn('flex gap-2.5', mine && 'flex-row-reverse')}>
                  <Avatar name={m.senderName ?? '?'} src={m.senderAvatar} size={30} className="mt-0.5" />
                  <div className={cn('max-w-[78%]', mine && 'items-end text-right')}>
                    <div
                      className={cn(
                        'inline-block rounded-2xl px-4 py-2.5 text-left text-[14.5px] leading-relaxed',
                        delivery
                          ? 'border-2 border-success/40 bg-card'
                          : mine
                            ? 'rounded-tr-sm bg-primary text-primary-foreground'
                            : 'rounded-tl-sm bg-card ring-1 ring-border'
                      )}
                    >
                      {delivery && (
                        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-success">
                          <PackageCheck className="h-3.5 w-3.5" /> Work shared
                        </p>
                      )}
                      <p className="whitespace-pre-line">{m.body}</p>
                      {m.attachments.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {m.attachments.map((a) => (
                            <li key={a.url}>
                              <a
                                href={a.url}
                                target="_blank"
                                rel="noreferrer"
                                className={cn(
                                  'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs',
                                  mine && !delivery ? 'bg-white/10 hover:bg-white/20' : 'bg-secondary hover:bg-muted'
                                )}
                              >
                                <FileText className="h-3.5 w-3.5" /> <span className="truncate">{a.name}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <p className="mt-1 px-1 text-[11px] text-muted-foreground">{timeAgo(m.createdAt)}</p>
                  </div>
                </div>
              );
            })}
            <ScrollToBottom count={thread.length} />
          </div>

          {open ? (
            <Composer contractId={c.id} canDeliver={!isStudent && ['active', 'revision'].includes(c.status)} />
          ) : (
            <p className="border-t px-5 py-4 text-center text-sm text-muted-foreground">This workspace is closed.</p>
          )}
        </section>

        {/* Sidebar */}
        <aside className="space-y-4">
          {isStudent && c.status === 'delivered' && (
            <StudentDeliveryActions contractId={c.id} revisionsLeft={MAX_REVISIONS - c.revisionCount} />
          )}
          {isStudent && c.status === 'completed' && !review && other && <ReviewForm contractId={c.id} helperName={other.name} />}
          {review && (
            <div className="rounded-xl border bg-card p-5 shadow-soft">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{isStudent ? 'Your review' : 'Student’s review'}</p>
              <Stars value={review.rating} size={16} className="mt-2" />
              <p className="mt-2 text-sm leading-relaxed">{review.comment}</p>
            </div>
          )}
          {c.status === 'disputed' && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm">
              <p className="font-semibold text-destructive">Dispute under review</p>
              <p className="mt-1 text-foreground/80">{c.disputeReason}</p>
            </div>
          )}

          <div className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Progress</p>
            <ol className="mt-4 space-y-0">
              {steps.map((s, i) => (
                <li key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < steps.length - 1 && <span className={cn('absolute left-[11px] top-6 h-[calc(100%-18px)] w-0.5', s.done ? 'bg-success' : 'bg-border')} />}
                  <span className={cn('relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2', s.done ? 'border-success bg-success text-white' : 'border-border bg-card')}>
                    {s.done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div>
                    <p className={cn('text-sm', s.done ? 'font-semibold' : 'text-muted-foreground')}>{s.label}</p>
                    {s.at && s.done && <p className="text-xs text-muted-foreground">{formatDate(s.at, true, tz)}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Agreement</p>
            <dl className="mt-3 space-y-2.5 text-sm">
              {isStudent && <Row icon={Wallet} label="Agreed price" value={formatPrice(c.amount, c.currency)} bold />}
              <Row icon={CalendarClock} label="Due" value={`${formatDate(c.dueAt, false, tz)}${['active', 'revision'].includes(c.status) ? ` · ${timeLeft(c.dueAt)}` : ''}`} />
              <Row icon={PackageCheck} label="Follow-ups used" value={`${c.revisionCount} / ${MAX_REVISIONS}`} />
            </dl>
            {['awaiting_tutor', 'active', 'delivered', 'revision'].includes(c.status) && (
              <div className="mt-4 border-t pt-4"><DisputeButton contractId={c.id} /></div>
            )}
          </div>

          <details className="rounded-xl border bg-card p-5 shadow-soft" open={!isStudent}>
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-muted-foreground">The brief</summary>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge>{LEVELS[req.level]}</Badge>
              <Badge tone="muted">{HELP_TYPES[req.helpType].label}</Badge>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/85">{req.description}</p>
            {req.attachments.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {req.attachments.map((a) => (
                  <li key={a.url}>
                    <a href={a.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs hover:bg-secondary">
                      <FileText className="h-3.5 w-3.5 text-primary" /> <span className="truncate">{a.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-muted-foreground">Student’s deadline: {formatDate(req.deadline, true, tz)}</p>
          </details>
        </aside>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value, bold }: { icon: typeof Wallet; label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-muted-foreground"><Icon className="h-3.5 w-3.5" /> {label}</dt>
      <dd className={cn('text-right', bold && 'font-semibold')}>{value}</dd>
    </div>
  );
}
