import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Send } from 'lucide-react';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/dashboard/page-header';
import { requireUser } from '@/lib/auth';
import { getHelperOffers } from '@/lib/dashboard-queries';
import { formatPrice, plural, timeAgo } from '@/lib/utils';

const STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Awaiting student', tone: 'primary' },
  accepted: { label: 'Hired', tone: 'success' },
  declined: { label: 'Not selected', tone: 'muted' },
  withdrawn: { label: 'Withdrawn', tone: 'muted' },
};

export default async function MyOffersPage() {
  const user = await requireUser('/dashboard/offers');
  if (user.role !== 'helper') redirect('/dashboard/requests');
  const offers = await getHelperOffers(user.id);
  const sent = offers.length;
  const won = offers.filter((o) => o.status === 'accepted').length;

  return (
    <>
      <PageHeader
        title="My offers"
        description={sent ? `${plural(sent, 'offer')} sent · ${won} hired · ${Math.round((won / sent) * 100)}% win rate` : 'Offers you send on student requests appear here.'}
        action={<Button asChild><Link href="/requests">Find work</Link></Button>}
      />
      {offers.length === 0 ? (
        <EmptyState icon={Send} title="No offers yet" body="Browse open requests in your subjects and send your first offer." action={<Button asChild><Link href="/requests">Browse requests</Link></Button>} />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
          {offers.map((o) => {
            const s = STATUS[o.status];
            return (
              <li key={o.id}>
                <Link href={`/requests/${o.requestId}`} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-secondary/40">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{o.requestTitle}</p>
                    <p className="text-xs text-muted-foreground">Sent {timeAgo(o.createdAt)} · {plural(o.offerCount, 'competing offer')}</p>
                  </div>
                  <Badge tone={s.tone}>{s.label}</Badge>
                  <div className="w-28 text-right">
                    <p className="font-semibold">{formatPrice(o.amount)}</p>
                    <p className="text-xs text-muted-foreground">{plural(o.deliveryDays, 'day')}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
