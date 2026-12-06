import { firstName, plural } from '@/lib/utils';
import Link from 'next/link';
import {
  AlignLeft, ArrowRight, BadgeCheck, BookMarked, BookOpenCheck, Calculator, CheckCircle2, Clock, Code2, FileText, FlaskConical, Globe,
  Globe2, GraduationCap, Handshake, MessagesSquare, PenLine, PenSquare, Presentation, RefreshCcw, Repeat2, ScrollText, Smartphone,
  Sparkles, Star, Users, Workflow, type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Stars } from '@/components/ui/stars';
import { SubjectIcon } from '@/components/site/subject-icon';
import { Faq } from '@/components/site/faq';
import { ProblemCard } from '@/components/site/problem-card';
import { getRecentReviews, getSiteStats, getSubjects } from '@/lib/queries';
import { getProblemCategoryCounts, listProblems } from '@/lib/problems';
import { HELP_TYPES, type HelpType } from '@/lib/constants';

export default async function HomePage() {
  const [subjects, stats, reviews, problems, problemCounts] = await Promise.all([
    getSubjects(),
    getSiteStats(),
    getRecentReviews(3),
    listProblems({ sort: 'rated', perPage: 3 }),
    getProblemCategoryCounts(),
  ]);

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 paper-grid [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_70%)]" />
        <div className="container relative grid items-center gap-14 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium shadow-soft">
              <Sparkles className="h-3.5 w-3.5 text-accent" /> Essays · Reports · Thesis · Coding · Websites · Apps · Nursing · Child education
            </p>
            <h1 className="mt-6 text-balance text-[2.6rem] leading-[1.08] sm:text-6xl">
              Need help with your assignment? Get <span className="highlight italic">expert guidance</span> in any subject.
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-lg text-muted-foreground">
              Essays, reports, theses, summaries, paraphrasing, presentations, documentation, coding, websites and apps, in
              nursing, child education, business, IT and more. Send us your task and what you’d like to offer: the price is
              always negotiable, and a tutor guides you step by step on your deadline.
            </p>

            <form action="/post" method="get" className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border bg-card p-2 shadow-lift sm:flex-row">
              <label htmlFor="hero-title" className="sr-only">What do you need help with?</label>
              <input
                id="hero-title"
                name="title"
                placeholder="e.g. Feedback on my nursing case-study report"
                className="h-12 flex-1 rounded-xl bg-transparent px-4 text-[15px] outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" size="lg" variant="accent" className="h-12 rounded-xl">
                Get help <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> Free to ask</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> Price always negotiable</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> USD · AUD · NZD · GBP · EUR · NPR · INR</span>
            </div>
          </div>

          <HeroIllustration />
        </div>
      </section>

      {/* ───────── Stats strip ───────── */}
      <section className="border-b bg-card">
        <dl className="container grid grid-cols-2 divide-x divide-y md:grid-cols-4 md:divide-y-0">
          {[
            [`${stats.subjects}+`, 'Subjects covered'],
            [`${stats.completed}+`, 'Sessions completed'],
            [stats.avgRating ? `${stats.avgRating.toFixed(1)} / 5` : '—', 'Average rating'],
            ['< 3 hrs', 'Typical reply time'],
          ].map(([v, l]) => (
            <div key={l} className="px-6 py-7 text-center first:border-l-0">
              <dt className="sr-only">{l}</dt>
              <dd className="font-serif text-3xl text-primary">{v}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ───────── What we help with ───────── */}
      <section className="container pt-20">
        <SectionHeading eyebrow="What we help with" title="You need help with…" href="/post" link="Get help now" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {ASSIGNMENT_TYPES.map(([key, Icon]) => (
            <Link
              key={key}
              href={`/post?type=${key}`}
              className="group flex items-start gap-3.5 rounded-xl border bg-card p-4 transition-all hover:border-primary/30 hover:shadow-soft"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold group-hover:text-primary">{HELP_TYPES[key].label}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">{HELP_TYPES[key].hint}</span>
                {problemCounts.get(key) ? <span className="mt-1 block text-xs font-medium text-primary">{plural(problemCounts.get(key) ?? 0, 'solved example')}</span> : null}
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-6 rounded-xl border border-dashed bg-secondary/40 px-5 py-4 text-sm text-muted-foreground">
          <b className="text-foreground">In any subject:</b> nursing &amp; health, child &amp; early childhood education, education &amp; teaching,
          business, IT, engineering, maths, statistics, law, psychology and more.{' '}
          <Link href="/subjects" className="font-semibold text-primary hover:underline">See all subjects →</Link>
        </p>
      </section>

      {/* ───────── Subjects ───────── */}
      <section className="container py-20">
        <SectionHeading eyebrow="Subjects" title="Nursing, child education, IT and everything in between" href="/subjects" link="All subjects" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {subjects.slice(0, 16).map((s) => (
            <Link
              key={s.id}
              href={`/post?subject=${s.slug}`}
              className="group flex items-center gap-3.5 rounded-xl border bg-card p-4 transition-all hover:border-primary/30 hover:shadow-soft"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <SubjectIcon name={s.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{s.name}</span>
                <span className="text-xs font-medium text-primary opacity-80 group-hover:opacity-100">Get help →</span>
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
              [PenSquare, 'Send your problem', 'Describe it, upload the brief and your work so far, set your deadline and say what you’d like to offer. It’s free.'],
              [Handshake, 'Agree a price', 'We accept your offer or reply with a quote. Counter if you like: nothing starts until we both agree.'],
              [Users, 'Learn with your tutor', 'We assign a specialist from our team. Chat, share files and get feedback in your private workspace.'],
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
              <Link href="/post">Send us your problem <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ───────── Solved problems ───────── */}
      {problems.rows.length > 0 && (
        <section className="container pt-20">
          <SectionHeading eyebrow="Solved problems" title="See how our tutors explain it" href="/solved" link={`All ${problems.total} solved problems`} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {problems.rows.map((p) => <ProblemCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {/* ───────── Trust / features ───────── */}
      <section className="bg-primary text-primary-foreground">
        <div className="container grid gap-14 py-20 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="eyebrow !text-accent">Built on trust</p>
            <h2 className="mt-3 text-4xl sm:text-5xl">One team, accountable for your experience.</h2>
            <p className="mt-5 max-w-md text-lg text-primary-foreground/70">
              You deal with us, not a crowd of strangers. We price your request, choose your tutor and stay on hand until
              you’re happy.
            </p>
            <Button asChild variant="accent" size="lg" className="mt-8">
              <Link href="/how-it-works">See the full process</Link>
            </Button>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2">
            {[
              [BadgeCheck, 'Hand-picked team', 'We screen everyone on our team for subject knowledge and teaching ability, and match each task ourselves.'],
              [Handshake, 'Always negotiable', 'You name your offer and we agree a price together. Nothing starts until you accept.'],
              [RefreshCcw, 'Follow-ups included', 'Up to two follow-ups on every job, at no extra cost.'],
              [MessagesSquare, 'Private workspace', 'Chat, share files and track progress in one place.'],
              [Globe2, 'Your currency, your time zone', 'Offer in USD, AUD, NZD, GBP, EUR, NPR or INR, with deadlines in your local time.'],
              [FileText, 'Integrity first', 'Explanations and guidance that help you learn — not shortcuts.'],
            ].map(([Icon, t, b]) => {
              const I = Icon as typeof Handshake;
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

      {/* ───────── Join the team ───────── */}
      <section className="border-y bg-secondary/50">
        <div className="container flex flex-col gap-6 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="eyebrow">Careers</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Love teaching your subject? Join our tutor team.</h2>
            <p className="mt-2 max-w-xl text-muted-foreground">We find the students and agree the price — you focus on helping them learn.</p>
          </div>
          <Button asChild size="lg"><Link href="/careers">Join our team</Link></Button>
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
          <h2 className="relative mx-auto max-w-2xl text-4xl sm:text-5xl">Your deadline won’t wait. Neither do we.</h2>
          <p className="relative mx-auto mt-4 max-w-lg text-primary-foreground/70">
            Send us your problem in two minutes and hear back today.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" variant="accent"><Link href="/post">Get help now</Link></Button>
            <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10">
              <Link href="/solved">Browse solved problems</Link>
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

const ASSIGNMENT_TYPES: [HelpType, LucideIcon][] = [
  ['essay', PenLine],
  ['report', FileText],
  ['thesis', GraduationCap],
  ['summary', AlignLeft],
  ['paraphrasing', Repeat2],
  ['presentation', Presentation],
  ['documentation', BookMarked],
  ['coding', Code2],
  ['website', Globe],
  ['app_development', Smartphone],
  ['problem_set', Calculator],
  ['lab_report', FlaskConical],
  ['project', Workflow],
  ['exam_prep', BookOpenCheck],
  ['other', ScrollText],
];

/** Static product illustration: a report being priced. Purely decorative. */
function HeroIllustration() {
  const steps = [
    { who: 'Your offer', note: 'Feedback on structure and referencing', tone: 'bg-primary/[0.06] ring-1 ring-primary/15' },
    { who: 'Our reply', note: 'Detailed comments + one live session', tone: 'bg-secondary' },
    { who: 'Your counter-offer', note: 'Just the written comments, please', tone: 'bg-primary/[0.06] ring-1 ring-primary/15' },
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md lg:max-w-none animate-fade-up [animation-delay:150ms]">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/20 via-transparent to-primary/10 blur-2xl" />
      <div className="rounded-2xl border bg-card p-6 shadow-lift">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-medium text-primary">Nursing · Report</span>
          <span className="rounded-full bg-secondary px-2.5 py-0.5">Undergraduate</span>
          <span className="ml-auto inline-flex items-center gap-1 text-muted-foreground"><Clock className="h-3.5 w-3.5" /> Due Fri 5 pm AEDT</span>
        </div>
        <p className="mt-3 font-semibold">Feedback on my nursing case-study report (2,000 words)</p>
        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
          {['case-study-draft.docx', 'marking-rubric.pdf'].map((f) => (
            <span key={f} className="inline-flex items-center gap-1 rounded-md border px-2 py-1"><FileText className="h-3 w-3 text-primary" /> {f}</span>
          ))}
        </div>
        <div className="mt-4 space-y-2.5">
          {steps.map((s) => (
            <div key={s.who} className={`flex items-center gap-3 rounded-xl p-3 ${s.tone}`}>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{s.who}</p>
                <p className="truncate text-sm">{s.note}</p>
              </div>
              <p className="text-xs font-semibold text-primary">Negotiable</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-success/10 px-4 py-3 text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-success"><Handshake className="h-4 w-4" /> Price agreed</span>
          <span className="font-semibold text-primary">Workspace open →</span>
        </div>
      </div>
      <div className="absolute -bottom-6 -left-6 hidden rounded-xl border bg-card px-4 py-3 shadow-lift sm:flex items-center gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent/20"><Star className="h-4 w-4 fill-accent text-accent" /></span>
        <div>
          <p className="text-sm font-semibold">“My report finally made sense!”</p>
          <p className="text-xs text-muted-foreground">Rated 5 stars · Melbourne</p>
        </div>
      </div>
      <div className="absolute -right-4 -top-5 hidden rounded-xl border bg-card px-4 py-2.5 shadow-lift sm:block">
        <p className="flex items-center gap-1 text-xs text-muted-foreground"><GraduationCap className="h-3.5 w-3.5" /> Matched by our team</p>
        <p className="text-sm font-semibold text-success">Report-writing specialist</p>
      </div>
    </div>
  );
}
