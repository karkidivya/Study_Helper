import Link from 'next/link';
import { Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/dashboard/page-header';
import { ContractRow } from '@/components/dashboard/contract-row';
import { requireUser } from '@/lib/auth';
import { getUserContracts } from '@/lib/dashboard-queries';
import { cn } from '@/lib/utils';

const TABS = [
  { key: 'active', label: 'Active', statuses: ['awaiting_tutor', 'active', 'delivered', 'revision', 'disputed'] },
  { key: 'completed', label: 'Completed', statuses: ['completed'] },
  { key: 'all', label: 'All', statuses: [] },
] as const;

export default async function ContractsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser('/dashboard/contracts');
  const { tab = 'active' } = await searchParams;
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];
  const all = await getUserContracts(user.id, user.role);
  const rows = current.statuses.length ? all.filter((c) => (current.statuses as readonly string[]).includes(c.status)) : all;
  const helper = user.role === 'helper';

  return (
    <>
      <PageHeader title={helper ? 'My jobs' : 'My sessions'} description={helper ? 'Jobs our team has assigned to you.' : 'Requests with an agreed price, and your work with your tutor.'} />
      <div className="mb-4 flex gap-1 rounded-lg border bg-card p-1 shadow-soft w-fit">
        {TABS.map((t) => {
          const n = t.statuses.length ? all.filter((c) => (t.statuses as readonly string[]).includes(c.status)).length : all.length;
          return (
            <Link
              key={t.key}
              href={`/dashboard/contracts?tab=${t.key}`}
              className={cn('rounded-md px-4 py-1.5 text-sm font-medium', t.key === current.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              {t.label} <span className="opacity-60">{n}</span>
            </Link>
          );
        })}
      </div>
      {rows.length ? (
        <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-soft">{rows.map((c) => <ContractRow key={c.id} c={c} hidePrice={helper} />)}</div>
      ) : (
        <EmptyState
          icon={Briefcase}
          title={current.key === 'completed' ? 'Nothing completed yet' : 'No jobs here'}
          body={helper ? 'Jobs appear here when our team assigns you to a student.' : 'Accept a quote and your session appears here.'}
          action={helper ? undefined : <Button asChild><Link href="/post">Get a quote</Link></Button>}
        />
      )}
    </>
  );
}
