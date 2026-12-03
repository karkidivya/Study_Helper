import Link from 'next/link';
import { Clock, MessageSquareText, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { HELP_TYPES, LEVELS } from '@/lib/constants';
import type { RequestCard as R } from '@/lib/queries';
import { formatPrice, isWithinHours, plural, timeAgo, timeLeft } from '@/lib/utils';

export function RequestCard({ r }: { r: R }) {
  const urgent = isWithinHours(r.deadline, 48);
  return (
    <Link
      href={`/requests/${r.id}`}
      className="group block rounded-xl border bg-card p-5 shadow-soft transition-all hover:border-primary/25 hover:shadow-lift"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {r.subjectName && <Badge tone="primary">{r.subjectName}</Badge>}
        <Badge>{LEVELS[r.level]}</Badge>
        <Badge tone="muted">{HELP_TYPES[r.helpType].label}</Badge>
        <span className="ml-auto text-muted-foreground">{timeAgo(r.createdAt)}</span>
      </div>
      <h3 className="mt-3 font-sans text-[17px] font-semibold leading-snug text-foreground group-hover:text-primary">
        {r.title}
      </h3>
      <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{r.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Wallet className="h-4 w-4 text-muted-foreground" />
          {formatPrice(r.budgetMin)} – {formatPrice(r.budgetMax)}
        </span>
        <span className={`inline-flex items-center gap-1.5 ${urgent ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
          <Clock className="h-4 w-4" /> {timeLeft(r.deadline)}
        </span>
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <MessageSquareText className="h-4 w-4" /> {plural(r.offerCount, 'offer')}
        </span>
      </div>
    </Link>
  );
}
