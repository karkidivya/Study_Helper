import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { and, eq, sql } from 'drizzle-orm';
import {
  ArrowLeft, BadgeCheck, Briefcase, CalendarClock, Clock, Eye, FileText, GraduationCap, Lock, MessageSquareText, ShieldCheck, Wallet,
} from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RatingInline } from '@/components/ui/stars';
import { CancelRequestButton, FlagToast, HireButton, OfferForm, WithdrawOfferButton } from '@/components/site/request-actions';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { contracts, requests } from '@/lib/db/schema';
import { getOffersForRequest, getRequest } from '@/lib/queries';
import { HELP_TYPES, LEVELS, REQUEST_STATUS } from '@/lib/constants';
import { feePercent, formatDate, isWithinHours, formatPrice, plural, serviceFeeFor, timeAgo, timeLeft, firstName } from '@/lib/utils';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> };
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const r = isUuid(id) ? await getRequest(id) : null;
  return { title: r ? r.title : 'Request not found', robots: { index: r?.status === 'open' } };
}

export default async function RequestDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { posted } = await searchParams;
  if (!isUuid(id)) notFound();
  const [r, user] = await Promise.all([getRequest(id), getCurrentUser()]);
  if (!r) notFound();

  const isOwner = user?.id === r.studentId;
  const isVerifiedHelper = user?.role === 'helper' && user.helperStatus === 'approved';
  if (!isOwner && r.status === 'cancelled') notFound();

  const allOffers = await getOffersForRequest(r.id);
  const visibleOffers = allOffers.filter((o) => o.status !== 'withdrawn');
  const myOffer = user ? allOffers.find((o) => o.helperId === user.id) : undefined;
  const [contract] = isOwner || myOffer
    ? await db.select({ id: contracts.id }).from(contracts).where(eq(contracts.requestId, r.id))
    : [];

  if (!isOwner) {
    await db.update(requests).set({ viewCount: sql`${requests.viewCount} + 1` }).where(and(eq(requests.id, r.id)));
  }

  const canSeeFiles = isOwner || isVerifiedHelper;
  const status = REQUEST_STATUS[r.status];
  const urgent = isWithinHours(r.deadline, 48);

  return (
    <div className="border-t bg-secondary/30">
      <FlagToast show={posted === '1'} message="Your request is live! We’ll notify you as offers come in." />
      <div className="container py-10">
        <Link href={isOwner ? '/dashboard/requests' : '/requests'} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> {isOwner ? 'My requests' : 'All requests'}
        </Link>
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <article className="rounded-2xl border bg-card p-7 shadow-soft">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={status.tone}>{status.label}</Badge>
                {r.subjectName && <Badge tone="primary">{r.subjectName}</Badge>}
                <Badge>{LEVELS[r.level]}</Badge>
                <Badge tone="muted">{HELP_TYPES[r.helpType].label}</Badge>
              </div>
              <h1 className="mt-4 text-3xl leading-tight sm:text-4xl">{r.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">Posted {timeAgo(r.createdAt)} · {plural(r.viewCount, 'view')}</p>

              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
                <Stat icon={Wallet} label="Budget" value={`${formatPrice(r.budgetMin)}–${formatPrice(r.budgetMax).replace('Rs ', '')}`} />
                <Stat icon={CalendarClock} label="Deadline" value={formatDate(r.deadline)} />
                <Stat icon={Clock} label="Time left" value={timeLeft(r.deadline)} tone={urgent ? 'text-destructive' : undefined} />
                <Stat icon={MessageSquareText} label="Offers" value={String(visibleOffers.length)} />
              </dl>

              <h2 className="mt-8 font-sans text-sm font-semibold uppercase tracking-wider text-muted-foreground">Details</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/90">{r.description}</p>

              {r.attachments.length > 0 && (
                <div className="mt-8">
                  <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-muted-foreground">Attachments</h2>
                  {canSeeFiles ? (
                    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                      {r.attachments.map((a) => (
                        <li key={a.url}>
                          <a href={a.url} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm hover:border-primary/30 hover:bg-secondary/50">
                            <FileText className="h-4 w-4 text-primary" /> <span className="truncate">{a.name}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 flex items-center gap-2 rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground">
                      <Lock className="h-4 w-4" /> {plural(r.attachments.length, 'file')} — visible to verified helpers only
                    </p>
                  )}
                </div>
              )}
            </article>

            {/* Offers */}
            <section id="offers" className="rounded-2xl border bg-card p-7 shadow-soft scroll-mt-24">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl">Offers <span className="text-muted-foreground">({visibleOffers.length})</span></h2>
                {isOwner && r.status === 'open' && visibleOffers.length > 0 && (
                  <p className="text-xs text-muted-foreground">Sorted by rating, then price</p>
                )}
              </div>

              {isOwner ? (
                visibleOffers.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
                    <p className="font-semibold">Waiting for offers…</p>
                    <p className="mt-1 text-sm text-muted-foreground">Experts in {r.subjectName ?? 'this subject'} have been able to see your request since it was posted. We’ll notify you as offers arrive.</p>
                  </div>
                ) : (
                  <ul className="mt-6 space-y-4">
                    {visibleOffers.map((o) => (
                      <li key={o.id} className={`rounded-xl border p-5 ${o.status === 'accepted' ? 'border-success/40 bg-success/[0.03]' : o.status === 'declined' ? 'opacity-60' : ''}`}>
                        <div className="flex flex-wrap items-start gap-4">
                          <Link href={`/experts/${o.helperId}`}><Avatar name={o.helperName} src={o.helperAvatar} size={48} /></Link>
                          <div className="min-w-0 flex-1">
                            <Link href={`/experts/${o.helperId}`} className="inline-flex items-center gap-1.5 font-semibold hover:text-primary">
                              {o.helperName} <BadgeCheck className="h-4 w-4 text-primary" />
                            </Link>
                            <p className="truncate text-sm text-muted-foreground">{o.helperHeadline}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                              <RatingInline avg={o.ratingAvg} count={o.ratingCount} />
                              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Briefcase className="h-3 w-3" /> {o.completedCount} jobs</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-serif text-2xl text-primary">{formatPrice(o.amount)}</p>
                            <p className="text-xs text-muted-foreground">in {plural(o.deliveryDays, 'day')}</p>
                          </div>
                        </div>
                        <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">{o.message}</p>
                        <div className="mt-4 flex items-center justify-between border-t pt-4">
                          <span className="text-xs text-muted-foreground">Sent {timeAgo(o.createdAt)}</span>
                          {o.status === 'pending' && r.status === 'open' ? (
                            <HireButton offerId={o.id} name={o.helperName} total={formatPrice(o.amount + serviceFeeFor(o.amount))} />
                          ) : o.status === 'accepted' ? (
                            <Badge tone="success">Hired</Badge>
                          ) : (
                            <Badge tone="muted">Declined</Badge>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <div className="mt-5">
                  {visibleOffers.length > 0 ? (
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        {visibleOffers.slice(0, 6).map((o) => (
                          <Avatar key={o.id} name={o.helperName} src={o.helperAvatar} size={34} className="ring-2 ring-card" />
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground">{plural(visibleOffers.length, 'expert has', 'experts have')} sent offers. Offer details are private to the student.</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No offers yet — be the first.</p>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <aside className="h-fit space-y-4 lg:sticky lg:top-24">
            {isOwner ? (
              <div className="rounded-2xl border bg-card p-6 shadow-soft">
                <p className="font-semibold">Your request</p>
                {contract ? (
                  <>
                    <p className="mt-2 text-sm text-muted-foreground">You’ve hired a helper for this request.</p>
                    <Button asChild className="mt-4 w-full"><Link href={`/dashboard/contracts/${contract.id}`}>Open workspace</Link></Button>
                  </>
                ) : r.status === 'open' ? (
                  <>
                    <p className="mt-2 text-sm text-muted-foreground">Review offers below and hire the expert that fits best. You pay only when you hire.</p>
                    <div className="mt-4"><CancelRequestButton requestId={r.id} /></div>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">This request is {status.label.toLowerCase()}.</p>
                )}
              </div>
            ) : myOffer && myOffer.status !== 'withdrawn' ? (
              <div className="rounded-2xl border bg-card p-6 shadow-soft">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">Your offer</p>
                  <Badge tone={myOffer.status === 'accepted' ? 'success' : myOffer.status === 'declined' ? 'muted' : 'primary'}>
                    {myOffer.status === 'pending' ? 'Awaiting student' : myOffer.status === 'accepted' ? 'Hired 🎉' : 'Not selected'}
                  </Badge>
                </div>
                {myOffer.status === 'accepted' && contract ? (
                  <Button asChild className="mt-4 w-full"><Link href={`/dashboard/contracts/${contract.id}`}>Open workspace</Link></Button>
                ) : myOffer.status === 'pending' && r.status === 'open' ? (
                  <div className="mt-5">
                    <OfferForm requestId={r.id} feePct={feePercent()} initial={myOffer} />
                    <div className="mt-2 text-center"><WithdrawOfferButton offerId={myOffer.id} /></div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">{formatPrice(myOffer.amount)} · {plural(myOffer.deliveryDays, 'day')}</p>
                )}
              </div>
            ) : r.status !== 'open' ? (
              <div className="rounded-2xl border bg-card p-6 shadow-soft">
                <p className="font-semibold">No longer accepting offers</p>
                <p className="mt-2 text-sm text-muted-foreground">This student has already hired a helper.</p>
                <Button asChild variant="outline" className="mt-4 w-full"><Link href="/requests">Browse other requests</Link></Button>
              </div>
            ) : isVerifiedHelper ? (
              <div className="rounded-2xl border bg-card p-6 shadow-lift">
                <p className="text-lg font-semibold">Send an offer</p>
                <p className="mb-5 mt-1 text-sm text-muted-foreground">Student’s budget: {formatPrice(r.budgetMin)} – {formatPrice(r.budgetMax)}</p>
                <OfferForm requestId={r.id} feePct={feePercent()} />
              </div>
            ) : user?.role === 'helper' ? (
              <div className="rounded-2xl border border-accent/40 bg-accent/10 p-6">
                <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4" /> Verification required</p>
                <p className="mt-2 text-sm text-foreground/80">
                  {user.helperStatus === 'pending' ? 'Your profile is under review. You’ll be able to send offers once approved.' : 'Complete your helper profile and submit it for verification to start sending offers.'}
                </p>
                {user.helperStatus !== 'pending' && <Button asChild className="mt-4 w-full"><Link href="/dashboard/settings">Complete profile</Link></Button>}
              </div>
            ) : user ? (
              <div className="rounded-2xl border bg-card p-6 shadow-soft">
                <p className="font-semibold">Need similar help?</p>
                <p className="mt-2 text-sm text-muted-foreground">Post your own request and get offers from verified experts.</p>
                <Button asChild variant="accent" className="mt-4 w-full"><Link href="/post">Post a request</Link></Button>
              </div>
            ) : (
              <div className="rounded-2xl border bg-card p-6 shadow-soft">
                <p className="font-semibold">Can you help with this?</p>
                <p className="mt-2 text-sm text-muted-foreground">Join as a helper, get verified, and start earning by sharing your expertise.</p>
                <Button asChild className="mt-4 w-full"><Link href={`/signup?role=helper&next=/requests/${r.id}`}>Join as a helper</Link></Button>
                <Button asChild variant="ghost" className="mt-2 w-full"><Link href={`/login?next=/requests/${r.id}`}>Log in</Link></Button>
              </div>
            )}

            <div className="rounded-2xl border bg-card p-6 shadow-soft">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">About the student</p>
              <div className="mt-4 flex items-center gap-3">
                <Avatar name={r.studentName} size={40} />
                <div>
                  <p className="font-semibold">{firstName(r.studentName)}</p>
                  <p className="text-xs text-muted-foreground">Member since {new Date(r.studentSince).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</p>
                </div>
              </div>
              {r.studentInstitution && (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><GraduationCap className="h-4 w-4" /> {r.studentInstitution}</p>
              )}
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Eye className="h-4 w-4" /> Payment protected by escrow</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }: { icon: typeof Clock; label: string; value: string; tone?: string }) {
  return (
    <div className="bg-card p-4">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icon className="h-3.5 w-3.5" /> {label}</dt>
      <dd className={`mt-1 text-sm font-semibold ${tone ?? ''}`}>{value}</dd>
    </div>
  );
}
