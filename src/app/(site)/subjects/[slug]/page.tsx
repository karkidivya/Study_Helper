import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, PenSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SubjectIcon } from '@/components/site/subject-icon';
import { ProblemCard } from '@/components/site/problem-card';
import { Faq } from '@/components/site/faq';
import { getSubjectBySlug } from '@/lib/queries';
import { listProblems } from '@/lib/problems';
import { HELP_TYPES, MAX_COUNTERS, type HelpType } from '@/lib/constants';

type Props = { params: Promise<{ slug: string }> };

const TYPES = (Object.keys(HELP_TYPES) as HelpType[]).filter((k) => k !== 'other');

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getSubjectBySlug((await params).slug);
  if (!s) return { title: 'Subject not found' };
  return {
    title: `${s.name} assignment help`,
    description: `Guidance with ${s.name} essays, reports, projects and problem sets. Send us your problem and what you’d like to offer. ${s.description ?? ''}`.slice(0, 160),
  };
}

export default async function SubjectPage({ params }: Props) {
  const { slug } = await params;
  const s = await getSubjectBySlug(slug);
  if (!s || !s.isActive) notFound();
  const problems = await listProblems({ subject: slug, perPage: 3 });
  const post = `/post?subject=${s.slug}`;

  return (
    <>
      <section className="border-b bg-secondary/40">
        <div className="container py-14">
          <Link href="/subjects" className="text-sm text-muted-foreground hover:text-foreground">← All subjects</Link>
          <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-5">
              <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lift">
                <SubjectIcon name={s.icon} className="h-7 w-7" />
              </span>
              <div>
                <p className="eyebrow">{s.group}</p>
                <h1 className="mt-1 text-4xl sm:text-5xl">{s.name} help</h1>
                <p className="mt-2 max-w-xl text-muted-foreground">{s.description}</p>
              </div>
            </div>
            <Button asChild size="lg" variant="accent"><Link href={post}><PenSquare className="h-4 w-4" /> Get help with {s.name}</Link></Button>
          </div>
        </div>
      </section>

      <section className="container py-14">
        <h2 className="text-3xl">What do you need help with?</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">Pick the kind of task. You describe your problem and what you’d like to offer, and our team replies with a price and a plan.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TYPES.map((k) => (
            <Link
              key={k}
              href={`${post}&type=${k}`}
              className="group flex items-start justify-between gap-3 rounded-xl border bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift"
            >
              <span className="min-w-0">
                <span className="block font-semibold">{HELP_TYPES[k].label}</span>
                <span className="mt-0.5 block line-clamp-2 text-sm text-muted-foreground">{HELP_TYPES[k].hint}</span>
              </span>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-primary opacity-50 transition-opacity group-hover:opacity-100" />
            </Link>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Something else? <Link href={`${post}&type=other`} className="font-semibold text-primary hover:underline">Tell us about it</Link>.
        </p>
      </section>

      <section className="border-y bg-secondary/40">
        <div className="container grid gap-8 py-12 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-2xl">How it works for {s.name}</h2>
            <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              {[
                'Upload your brief, rubric and any drafts',
                'Say what you’d like to offer. Every price is negotiable',
                `We accept or quote, and you can counter up to ${MAX_COUNTERS} times`,
                'Our team assigns the right specialist once a price is agreed',
                'Learn in a private workspace: explanations, feedback, live sessions',
                'You write and submit your own work',
              ].map((t) => (
                <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {t}</li>
              ))}
            </ul>
          </div>
          <Button asChild size="lg"><Link href={post}>Send us your problem</Link></Button>
        </div>
      </section>

      {problems.rows.length > 0 && (
        <section className="container py-14">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="text-3xl">Solved {s.name} problems</h2>
            {problems.total > 3 && <Link href={`/solved?subject=${s.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary">See all <ArrowRight className="h-4 w-4" /></Link>}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{problems.rows.map((p) => <ProblemCard key={p.id} p={p} />)}</div>
        </section>
      )}

      <section className="container max-w-3xl py-14">
        <h2 className="mb-6 text-center text-3xl">Common questions</h2>
        <Faq />
      </section>
    </>
  );
}
