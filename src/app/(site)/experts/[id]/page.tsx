import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, Briefcase, CalendarDays, Clock, GraduationCap, Languages, MessageSquareQuote, School, ShieldCheck, Star } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Stars } from '@/components/ui/stars';
import { getHelper } from '@/lib/queries';
import { timeAgo, firstName } from '@/lib/utils';

type Props = { params: Promise<{ id: string }> };

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const h = isUuid(id) ? await getHelper(id) : null;
  if (!h) return { title: 'Tutor not found' };
  return { title: `${h.name} — ${h.headline ?? 'Tutor'}`, description: h.bio?.slice(0, 160) };
}

export default async function ExpertProfilePage({ params }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const h = await getHelper(id);
  if (!h) notFound();

  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: h.reviews.filter((r) => r.rating === n).length }));

  return (
    <div className="border-t bg-secondary/30">
      <div className="container grid gap-8 py-12 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* Profile header */}
          <section className="rounded-2xl border bg-card p-7 shadow-soft">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <Avatar name={h.name} src={h.avatarUrl} size={96} className="ring-4 ring-secondary" />
              <div className="flex-1">
                <h1 className="flex flex-wrap items-center gap-2 text-3xl sm:text-4xl">
                  {h.name}
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 font-sans text-xs font-semibold text-primary">
                    <BadgeCheck className="h-3.5 w-3.5" /> Our team
                  </span>
                </h1>
                <p className="mt-1.5 text-lg text-muted-foreground">{h.headline}</p>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  {h.ratingCount > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <Star className="h-4 w-4 fill-accent text-accent" />
                      <b>{h.ratingAvg.toFixed(1)}</b> <span className="text-muted-foreground">({h.ratingCount} reviews)</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Briefcase className="h-4 w-4" /> {h.completedCount} sessions completed</span>
                  {h.yearsExperience ? (
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Clock className="h-4 w-4" /> {h.yearsExperience}+ yrs teaching</span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground"><CalendarDays className="h-4 w-4" /> Joined {new Date(h.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-7 shadow-soft">
            <h2 className="text-2xl">About</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/85">{h.bio || 'This tutor hasn’t written a bio yet.'}</p>
            <dl className="mt-6 grid gap-4 border-t pt-6 sm:grid-cols-2">
              {h.education && <Info icon={GraduationCap} label="Degree" value={h.education} />}
              {h.institution && <Info icon={School} label="Campus" value={h.institution} />}
              {h.languages && <Info icon={Languages} label="Languages" value={h.languages} />}
            </dl>
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold">Subjects</p>
              <div className="flex flex-wrap gap-2">
                {h.subjects.map((s) => (
                  <Link key={s.slug} href={`/subjects/${s.slug}`} className="rounded-lg border bg-secondary/60 px-3 py-1.5 text-sm hover:border-primary/30 hover:bg-secondary">
                    {s.name}
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border bg-card p-7 shadow-soft">
            <h2 className="text-2xl">Reviews</h2>
            {h.reviews.length === 0 ? (
              <p className="mt-3 text-muted-foreground">No reviews yet — be among the first to learn with {firstName(h.name)}.</p>
            ) : (
              <>
                <div className="mt-5 grid gap-6 border-b pb-6 sm:grid-cols-[auto_1fr] sm:items-center">
                  <div className="text-center sm:pr-6 sm:border-r">
                    <p className="font-serif text-5xl text-primary">{h.ratingAvg.toFixed(1)}</p>
                    <Stars value={h.ratingAvg} size={16} className="mt-1" />
                    <p className="mt-1 text-xs text-muted-foreground">{h.ratingCount} reviews</p>
                  </div>
                  <div className="space-y-1.5">
                    {dist.map(({ n, c }) => (
                      <div key={n} className="flex items-center gap-3 text-sm">
                        <span className="w-3 text-muted-foreground">{n}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${(c / h.reviews.length) * 100}%` }} />
                        </div>
                        <span className="w-6 text-right text-xs text-muted-foreground">{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <ul className="divide-y">
                  {h.reviews.map((r) => (
                    <li key={r.id} className="py-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.studentName} size={34} />
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{firstName(r.studentName)}</p>
                          <p className="text-xs text-muted-foreground">{r.requestTitle}</p>
                        </div>
                        <div className="text-right">
                          <Stars value={r.rating} />
                          <p className="text-xs text-muted-foreground">{timeAgo(r.createdAt)}</p>
                        </div>
                      </div>
                      <p className="mt-3 leading-relaxed text-foreground/85">{r.comment}</p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        {/* Sticky hire card */}
        <aside className="lg:sticky lg:top-24 h-fit space-y-4">
          <div className="rounded-2xl border bg-card p-6 shadow-lift">
            <p className="text-lg font-semibold">Want to learn with {firstName(h.name)}?</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Send us your problem with what you’d like to offer and ask for {firstName(h.name)}. The price is negotiable, and we’ll assign them if they’re available.
            </p>
            <Button asChild size="lg" variant="accent" className="mt-5 w-full">
              <Link href={`/post?tutor=${h.id}${h.subjects[0] ? `&subject=${h.subjects[0].slug}` : ''}`}>
                <MessageSquareQuote className="h-4 w-4" /> Get help from {firstName(h.name)}
              </Link>
            </Button>
            <ul className="mt-5 space-y-2.5 border-t pt-5 text-sm text-muted-foreground">
              <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Price: negotiable</li>
              <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Up to 2 follow-ups included</li>
              <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Qualifications checked by our team</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof Star; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      <div>
        <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm">{value}</dd>
      </div>
    </div>
  );
}
