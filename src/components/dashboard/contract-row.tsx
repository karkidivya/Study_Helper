import Link from 'next/link';
import { ChevronRight, UserRoundSearch } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { CONTRACT_STATUS, type ContractStatus } from '@/lib/constants';
import { formatPrice, timeLeft } from '@/lib/utils';

export type ContractRowData = {
  id: string;
  number: string;
  title: string;
  status: ContractStatus;
  amount: number;
  currency: string;
  dueAt: Date;
  otherName: string | null; // null while the team is still assigning a tutor
  otherAvatar: string | null;
};

/** Tutors don't see what the student agreed to pay: pass hidePrice on their views. */
export function ContractRow({ c, hidePrice = false }: { c: ContractRowData; hidePrice?: boolean }) {
  const s = CONTRACT_STATUS[c.status];
  const live = ['active', 'revision'].includes(c.status);
  return (
    <Link href={`/dashboard/contracts/${c.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-secondary/50">
      {c.otherName ? (
        <Avatar name={c.otherName} src={c.otherAvatar} size={40} />
      ) : (
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          <UserRoundSearch className="h-5 w-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium group-hover:text-primary">{c.title}</p>
        <p className="text-xs text-muted-foreground">
          {c.otherName ?? 'Tutor being assigned'} · {c.number}
          {live && <> · <span className="font-medium text-foreground/80">{timeLeft(c.dueAt)}</span></>}
        </p>
      </div>
      <Badge tone={s.tone} className="hidden sm:inline-flex">{s.label}</Badge>
      {!hidePrice && <span className="w-24 text-right text-sm font-semibold">{formatPrice(c.amount, c.currency)}</span>}
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}
