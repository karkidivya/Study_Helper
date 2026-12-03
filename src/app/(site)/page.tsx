import { firstName } from '@/lib/utils';
import Link from 'next/link';
import {
  ArrowRight, BadgeCheck, CheckCircle2, Clock, FileText, Lock, MessagesSquare, PenSquare, RefreshCcw,
  ShieldCheck, Sparkles, Star, Users, Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Stars } from '@/components/ui/stars';
import { HelperCard } from '@/components/site/helper-card';
import { RequestCard } from '@/components/site/request-card';
import { SubjectIcon } from '@/components/site/subject-icon';
import { Faq } from '@/components/site/faq';
import { getFeaturedHelpers, getRecentReviews, getSiteStats, getSubjectCounts, getSubjects, searchRequests } from '@/lib/queries';

export default async function HomePage() {
  const [subjects, helpers, stats, reviews, open, counts] = await Promise.all([
    getSubjects(),
    getFeaturedHelpers(6),
    getSiteStats(),
    getRecentReviews(3),
    searchRequests({ perPage: 4 }),
    getSubjectCounts(),
  ]);

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 paper-grid [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_70%)]" />
        <div className="container relative grid items-center gap-14 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium shadow-soft">
              <Sparkles className="h-3.5 w-3.5 text-accent" /> {stats.helpers}+ verified experts across {stats.subjects} subjects
            </p>
            <h1 className="mt-6 text-balance text-[2.6rem] leading-[1.08] sm:text-6xl">
              Stuck on an assignment? Get help from a <span className="highlight italic">verified expert</span>.
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-lg text-muted-foreground">
              Describe what you’re stuck on, compare offers from tutors who know the subject, and pay only when you’re
              happy with the help.
            </p>

            <form action="/post" method="get" className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border bg-card p-2 shadow-lift sm:flex-row">
              <label htmlFor="hero-title" className="sr-only">What do you need help with?</label>
              <input
                id="hero-title"
                name="title"
                placeholder="e.g. Explain how to solve differential equations"
                className="h-12 flex-1 rounded-xl bg-transparent px-4 text-[15px] outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" size="lg" variant="accent" className="h-12 rounded-xl">
                Get offers <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> Free to post</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> Offers in minutes</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> Escrow-protected</span>
            </div>
          </div>

          <HeroIllustration />
        </div>
      </section>

      {/* ───────── Stats strip ───────── */}
      <section className="border-b bg-card">
        <dl className="container grid grid-cols-2 divide-x divide-y md:grid-cols-4 md:divide-y-0">
          {[
            [`${stats.helpers}+`, 'Verified helpers'],
            [`${stats.completed}+`, 'Jobs completed'],
            [stats.avgRating ? `${stats.avgRating.toFixed(1)} / 5` : '—', 'Average rating'],
            ['< 30 min', 'Typical first offer'],
          ].map(([v, l]) => (
            <div key={l} className="px-6 py-7 text-center first:border-l-0">
              <dt className="sr-only">{l}</dt>
              <dd className="font-serif text-3xl text-primary">{v}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ───────── Subjects ───────── */}
      <section className="container py-20">
        <SectionHeading eyebrow="Subjects" title="Help in whatever you’re studying" href="/subjects" link="All subjects" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {subjects.slice(0, 12).map((s) => (
            <Link
              key={s.id}
              href={`/subjects/${s.slug}`}
              className="group flex items-center gap-3.5 rounded-xl border bg-card p-4 transition-all hover:border-primary/30 hover:shadow-soft"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <SubjectIcon name={s.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{s.name}</span>
                <span className="text-xs text-muted-foreground">{counts.helpers.get(s.id) ?? 0} experts</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────── How it works ───────── */}
      <section className="border-y bg-secondary/50">
        <div className="container py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 text-4xl sm:text-5xl">Three steps to getting unstuck</h2>
          </div>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              [PenSquare, 'Post your request', 'Tell us the subject, what you’re stuck on, your deadline and budget. Attach your brief or notes. It’s free.'],
              [Users, 'Compare offers', 'Verified experts send offers with a price and timeline. Check their ratings, reviews and background, then hire.'],
              [ShieldCheck, 'Learn & approve', 'Work together in a private workspace. Your payment stays in escrow until you approve the help you received.'],
            ].map(([Icon, title, body], i) => {
              const I = Icon as typeof PenSquare;
              return (
                <li key={i} className="relative rounded-2xl border bg-card p-7 shadow-soft">
                  <span className="absolute right-6 top-5 font-serif text-6xl text-primary/[0.08]">{i + 1}</span>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <I className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-2xl">{title as string}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{body as string}</p>
                </li>
              );
            })}
          </ol>
          <div className="mt-10 text-center">
            <Button asChild size="lg">
              <Link href="/post">Post a request — it’s free <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ───────── Featured experts ───────── */}
      {helpers.length > 0 && (
        <section className="container py-20">
          <SectionHeading eyebrow="Top-rated" title="Meet some of our experts" href="/experts" link="Browse all experts" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {helpers.map((h) => <HelperCard key={h.id} h={h} />)}
          </div>
        </section>
      )}

      {/* ───────── Trust / features ───────── */}
      <section className="bg-primary text-primary-foreground">
        <div className="container grid gap-14 py-20 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="eyebrow !text-accent">Built on trust</p>
            <h2 className="mt-3 text-4xl sm:text-5xl">Safe for students. Fair for helpers.</h2>
            <p className="mt-5 max-w-md text-lg text-primary-foreground/70">
              Every part of the process is designed so both sides know exactly where they stand — before, during and
              after the work.
            </p>
            <Button asChild variant="accent" size="lg" className="mt-8">
              <Link href="/how-it-works">See the full process</Link>
            </Button>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2">
            {[
              [BadgeCheck, 'Verified experts', 'Profiles are reviewed by our team before helpers can send a single offer.'],
              [Lock, 'Escrow payments', 'Funds are held safely and released only when you approve the delivery.'],
              [RefreshCcw, 'Free revisions', 'Up to two revisions on every job, at no extra cost.'],
              [MessagesSquare, 'Private workspace', 'Chat, share files and track progress in one place.'],
              [Wallet, 'eSewa & Khalti', 'Pay the way you already do, in Nepali rupees.'],
              [FileText, 'Integrity first', 'Explanations and guidance that help you learn — not shortcuts.'],
            ].map(([Icon, t, b]) => {
              const I = Icon as typeof Lock;
              return (
                <div key={t as string} className="bg-primary p-6">
                  <I className="h-5 w-5 text-accent" />
                  <p className="mt-3 font-semibold">{t as string}</p>
                  <p className="mt-1 text-sm leading-relaxed text-primary-foreground/65">{b as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── Testimonials ───────── */}
      {reviews.length > 0 && (
        <section className="container py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Student stories</p>
            <h2 className="mt-3 text-4xl sm:text-5xl">What students say</h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="flex flex-col rounded-2xl border bg-card p-7 shadow-soft">
                <Stars value={r.rating} size={16} />
                <blockquote className="mt-4 flex-1 font-serif text-lg leading-relaxed">“{r.comment}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t pt-5">
                  <Avatar name={r.studentName} size={36} />
                  <span className="text-sm font-semibold">{firstName(r.studentName)} {r.studentName.split(' ')[1]?.[0] ?? ''}.</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ───────── For helpers ───────── */}
      <section className="border-y bg-secondary/50">
        <div className="container grid gap-12 py-20 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <p className="eyebrow">For tutors & experts</p>
            <h2 className="mt-3 text-4xl sm:text-5xl">Share what you know. Earn on your schedule.</h2>
            <ul className="mt-6 space-y-3">
              {['Choose the requests that fit your expertise', 'Set your own price for every offer', 'Guaranteed payment from escrow once work is approved'].map((t) => (
                <li key={t} className="flex gap-2.5 text-[15px]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" /> {t}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/become-a-helper">Become a helper</Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="/requests">Browse open requests</Link></Button>
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold text-muted-foreground">Latest open requests</p>
            {open.rows.map((r) => <RequestCard key={r.id} r={r} />)}
          </div>
        </div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section className="container grid gap-12 py-20 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <p className="eyebrow">FAQ</p>
          <h2 className="mt-3 text-4xl">Questions, answered</h2>
          <p className="mt-4 text-muted-foreground">
            Can’t find what you’re looking for? <Link href="/contact" className="text-primary underline underline-offset-2">Contact our team</Link>.
          </p>
        </div>
        <Faq />
      </section>

      {/* ───────── Final CTA ───────── */}
      <section className="container">
        <div className="relative overflow-hidden rounded-3xl bg-primary px-8 py-16 text-center text-primary-foreground sm:px-16">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
          <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <h2 className="relative mx-auto max-w-2xl text-4xl sm:text-5xl">Your deadline won’t wait. Neither do our experts.</h2>
          <p className="relative mx-auto mt-4 max-w-lg text-primary-foreground/70">
            Post your request in two minutes and start receiving offers today.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" variant="accent"><Link href="/post">Post a request</Link></Button>
            <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10">
              <Link href="/experts">Browse experts</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ eyebrow, title, href, link }: { eyebrow: string; title: string; href: string; link: string }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-3 text-4xl sm:text-[2.75rem]">{title}</h2>
      </div>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:gap-2 transition-all">
        {link} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

/** Static product illustration: a request receiving offers. Purely decorative. */
function HeroIllustration() {
  const offers = [
    { name: 'Dr. Prakash Adhikari', meta: 'PhD Mathematics · 4.9 ★', price: 'Rs 1,800', days: '2 days' },
    { name: 'Nisha Gurung', meta: 'MSc Applied Maths · 4.8 ★', price: 'Rs 1,500', days: '3 days' },
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md lg:max-w-none animate-fade-up [animation-delay:150ms]">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/20 via-transparent to-primary/10 blur-2xl" />
      <div className="rounded-2xl border bg-card p-6 shadow-lift">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-medium text-primary">Mathematics</span>
          <span className="rounded-full bg-secondary px-2.5 py-0.5">Bachelor’s</span>
          <span className="ml-auto inline-flex items-center gap-1 text-muted-foreground"><Clock className="h-3.5 w-3.5" /> 3d left</span>
        </div>
        <p className="mt-3 font-semibold">Help me understand Laplace transforms for my ODE assignment</p>
        <p className="mt-1 text-sm text-muted-foreground">I can do the basics but get lost with partial fractions and initial conditions…</p>
        <div className="mt-5 space-y-2.5">
          {offers.map((o, i) => (
            <div key={o.name} className={`flex items-center gap-3 rounded-xl border p-3 ${i === 0 ? 'border-success/40 bg-success/[0.04]' : ''}`}>
              <Avatar name={o.name} size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{o.name}</p>
                <p className="text-xs text-muted-foreground">{o.meta}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{o.price}</p>
                <p className="text-xs text-muted-foreground">{o.days}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-secondary px-4 py-3 text-sm">
          <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-success" /> Payment held in escrow</span>
          <span className="font-semibold text-primary">Hire →</span>
        </div>
      </div>
      <div className="absolute -bottom-6 -left-6 hidden rounded-xl border bg-card px-4 py-3 shadow-lift sm:flex items-center gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent/20"><Star className="h-4 w-4 fill-accent text-accent" /></span>
        <div>
          <p className="text-sm font-semibold">“Finally understood it!”</p>
          <p className="text-xs text-muted-foreground">Rated 5 stars · 2 min ago</p>
        </div>
      </div>
      <div className="absolute -right-4 -top-5 hidden rounded-xl border bg-card px-4 py-2.5 shadow-lift sm:block">
        <p className="text-xs text-muted-foreground">New offer received</p>
        <p className="text-sm font-semibold text-success">+3 in the last hour</p>
      </div>
    </div>
  );
}
