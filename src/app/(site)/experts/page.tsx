import type { Metadata } from 'next';
import Link from 'next/link';
import { UserSearch } from 'lucide-react';
import { Filters } from '@/components/site/filters';
import { HelperCard } from '@/components/site/helper-card';
import { Pagination } from '@/components/site/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { getSubjects, searchHelpers } from '@/lib/queries';
import { plural } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Find an expert',
  description: 'Browse verified tutors and subject experts. Filter by subject, rating and price.',
};

type SP = { q?: string; subject?: string; rating?: string; sort?: string; page?: string };

export default async function ExpertsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [subjects, result] = await Promise.all([
    getSubjects(),
    searchHelpers({
      q: sp.q,
      subject: sp.subject,
      minRating: sp.rating ? Number(sp.rating) : undefined,
      sort: sp.sort,
      page: Number(sp.page) || 1,
    }),
  ]);
  const current = subjects.find((s) => s.slug === sp.subject);

  return (
    <div className="container py-12">
      <header className="mb-8 max-w-2xl">
        <p className="eyebrow">Experts</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">{current ? `${current.name} experts` : 'Find the right expert'}</h1>
        <p className="mt-3 text-muted-foreground">
          Every helper is verified by our team. Compare ratings, experience and rates — or post a request and let experts come to you.
        </p>
      </header>
      <Filters
        placeholder="Search by name, skill or topic…"
        selects={[
          { name: 'subject', label: 'Subject', options: [{ value: '', label: 'All subjects' }, ...subjects.map((s) => ({ value: s.slug, label: s.name }))] },
          { name: 'rating', label: 'Rating', options: [{ value: '', label: 'Any rating' }, { value: '4.5', label: '4.5★ & up' }, { value: '4', label: '4★ & up' }] },
          {
            name: 'sort',
            label: 'Sort',
            options: [
              { value: '', label: 'Top rated' },
              { value: 'jobs', label: 'Most jobs' },
              { value: 'price_asc', label: 'Rate: low to high' },
              { value: 'price_desc', label: 'Rate: high to low' },
            ],
          },
        ]}
      />
      <p className="mb-5 mt-6 text-sm text-muted-foreground">{plural(result.total, 'expert')} found</p>
      {result.rows.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {result.rows.map((h) => <HelperCard key={h.id} h={h} />)}
        </div>
      ) : (
        <EmptyState
          icon={UserSearch}
          title="No experts match those filters"
          body="Try a broader search — or post your request and let qualified helpers find you."
          action={<Button asChild><Link href="/post">Post a request</Link></Button>}
        />
      )}
      <Pagination page={result.page} pages={result.pages} basePath="/experts" params={sp} />
    </div>
  );
}
