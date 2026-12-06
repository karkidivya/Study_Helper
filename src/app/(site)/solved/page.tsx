import type { Metadata } from 'next';
import Link from 'next/link';
import { BookCheck, Info } from 'lucide-react';
import { Filters } from '@/components/site/filters';
import { Pagination } from '@/components/site/pagination';
import { ProblemCard } from '@/components/site/problem-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { getSubjects } from '@/lib/queries';
import { getProblemCategoryCounts, listProblems } from '@/lib/problems';
import { HELP_TYPES, type HelpType } from '@/lib/constants';
import { cn, plural } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Solved problems',
  description: 'Worked solutions to common coding, essay, maths and lab-report problems, explained step by step by our tutors. Rate them and ask questions.',
};

type SP = { q?: string; type?: string; subject?: string; sort?: string; page?: string };

export default async function SolvedProblemsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const category = sp.type && sp.type in HELP_TYPES ? (sp.type as HelpType) : undefined;
  const [subjects, counts, result] = await Promise.all([
    getSubjects(),
    getProblemCategoryCounts(),
    listProblems({ q: sp.q, category, subject: sp.subject, sort: sp.sort, page: Number(sp.page) || 1 }),
  ]);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const chipHref = (type?: string) => {
    const p = new URLSearchParams(Object.entries({ ...sp, type, page: undefined }).filter(([, v]) => v) as [string, string][]);
    return `/solved${p.size ? `?${p}` : ''}`;
  };

  return (
    <div className="container py-12">
      <header className="mb-8 max-w-2xl">
        <p className="eyebrow">Solved problems</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">{category ? HELP_TYPES[category].label : 'Learn from worked solutions'}</h1>
        <p className="mt-3 text-muted-foreground">
          Common coding, essay, maths and lab-report problems, solved step by step by our tutors. Rate the ones that helped and ask questions in the comments.
        </p>
      </header>

      <nav aria-label="Assignment type" className="mb-5 flex flex-wrap gap-2">
        <Chip href={chipHref()} active={!category} label="All" n={total} />
        {(Object.keys(HELP_TYPES) as HelpType[])
          .filter((k) => counts.get(k))
          .map((k) => <Chip key={k} href={chipHref(k)} active={category === k} label={HELP_TYPES[k].short} n={counts.get(k) ?? 0} />)}
      </nav>

      <Filters
        placeholder="Search problems, e.g. linked list, thesis statement, RC circuit…"
        selects={[
          { name: 'subject', label: 'Subject', options: [{ value: '', label: 'All subjects' }, ...subjects.map((s) => ({ value: s.slug, label: s.name }))] },
          {
            name: 'sort',
            label: 'Sort',
            options: [
              { value: '', label: 'Newest' },
              { value: 'rated', label: 'Top rated' },
              { value: 'discussed', label: 'Most discussed' },
            ],
          },
        ]}
      />

      <p className="mb-5 mt-6 text-sm text-muted-foreground">{plural(result.total, 'solved problem')}</p>
      {result.rows.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {result.rows.map((p) => <ProblemCard key={p.id} p={p} />)}
        </div>
      ) : (
        <EmptyState
          icon={BookCheck}
          title="No solved problems match that yet"
          body="Send us your own problem instead and a tutor will walk you through it."
          action={<Button asChild><Link href={`/post${category ? `?type=${category}` : ''}`}>Get help with my problem</Link></Button>}
        />
      )}
      <Pagination page={result.page} pages={result.pages} basePath="/solved" params={sp} />

      <p className="mt-12 flex items-start gap-2 rounded-xl border bg-secondary/40 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        These are worked examples for learning and revision. Use them to understand the method, then do your own assignment in your own words, as our{' '}
        <Link href="/integrity" className="underline underline-offset-2">Academic Integrity Policy</Link> asks.
      </p>
    </div>
  );
}

function Chip({ href, active, label, n }: { href: string; active: boolean; label: string; n: number }) {
  return (
    <Link
      href={href}
      scroll={false}
      className={cn('rounded-full border px-3.5 py-1.5 text-sm transition-colors', active ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}
    >
      {label} <span className={active ? 'text-primary-foreground/70' : 'text-muted-foreground'}>{n}</span>
    </Link>
  );
}
