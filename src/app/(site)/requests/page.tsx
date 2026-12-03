import type { Metadata } from 'next';
import Link from 'next/link';
import { Inbox, ShieldCheck } from 'lucide-react';
import { Filters } from '@/components/site/filters';
import { RequestCard } from '@/components/site/request-card';
import { Pagination } from '@/components/site/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { HELP_TYPES, LEVELS } from '@/lib/constants';
import { getSubjectCounts, getSubjects, searchRequests } from '@/lib/queries';
import { getCurrentUser } from '@/lib/auth';
import { plural } from '@/lib/utils';
import { SubjectIcon } from '@/components/site/subject-icon';

export const metadata: Metadata = { title: 'Open requests', description: 'Browse open requests from students and send offers.' };

type SP = { q?: string; subject?: string; level?: string; type?: string; sort?: string; page?: string };

export default async function RequestsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [subjects, result, counts, user] = await Promise.all([
    getSubjects(),
    searchRequests({ ...sp, page: Number(sp.page) || 1 }),
    getSubjectCounts(),
    getCurrentUser(),
  ]);

  return (
    <div className="container grid gap-8 py-12 lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Subjects</p>
        <nav className="space-y-0.5 text-sm">
          <Link href="/requests" className={`flex items-center justify-between rounded-lg px-3 py-2 ${!sp.subject ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}>
            All subjects
          </Link>
          {subjects.map((s) => (
            <Link
              key={s.id}
              href={`/requests?subject=${s.slug}`}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 ${sp.subject === s.slug ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
            >
              <SubjectIcon name={s.icon} className="h-4 w-4 opacity-70" />
              <span className="flex-1 truncate">{s.name}</span>
              <span className="text-xs opacity-60">{counts.open.get(s.id) ?? 0}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div>
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Marketplace</p>
            <h1 className="mt-2 text-4xl sm:text-5xl">Open requests</h1>
            <p className="mt-2 text-muted-foreground">Students looking for help right now. Verified helpers can send offers.</p>
          </div>
          {user?.role === 'helper' && user.helperStatus !== 'approved' && (
            <Link href="/dashboard/settings" className="inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
              <ShieldCheck className="h-4 w-4" /> Get verified to send offers →
            </Link>
          )}
        </header>
        <Filters
          placeholder="Search requests…"
          selects={[
            { name: 'subject', label: 'Subject', options: [{ value: '', label: 'All subjects' }, ...subjects.map((s) => ({ value: s.slug, label: s.name }))] },
            { name: 'level', label: 'Level', options: [{ value: '', label: 'Any level' }, ...Object.entries(LEVELS).map(([v, l]) => ({ value: v, label: l }))] },
            { name: 'type', label: 'Help type', options: [{ value: '', label: 'Any type' }, ...Object.entries(HELP_TYPES).map(([v, t]) => ({ value: v, label: t.label }))] },
            {
              name: 'sort',
              label: 'Sort',
              options: [
                { value: '', label: 'Newest' },
                { value: 'budget', label: 'Highest budget' },
                { value: 'deadline', label: 'Deadline soonest' },
                { value: 'fewest_offers', label: 'Fewest offers' },
              ],
            },
          ]}
        />
        <p className="mb-4 mt-6 text-sm text-muted-foreground">{plural(result.total, 'open request')}</p>
        {result.rows.length ? (
          <div className="space-y-3">{result.rows.map((r) => <RequestCard key={r.id} r={r} />)}</div>
        ) : (
          <EmptyState
            icon={Inbox}
            title="No open requests match"
            body="Try clearing filters, or check back soon — new requests are posted throughout the day."
            action={<Button asChild variant="outline"><Link href="/requests">Clear filters</Link></Button>}
          />
        )}
        <Pagination page={result.page} pages={result.pages} basePath="/requests" params={sp} />
      </div>
    </div>
  );
}
