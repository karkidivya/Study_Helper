import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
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
  dueAt: Date;
  otherName: string;
  otherAvatar: string | null;
};

export function ContractRow({ c }: { c: ContractRowData }) {
  const s = CONTRACT_STATUS[c.status];
  const live = ['active', 'revision'].includes(c.status);
  return (
    <Link href={`/dashboard/contracts/${c.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-secondary/50">
      <Avatar name={c.otherName} src={c.otherAvatar} size={40} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium group-hover:text-primary">{c.title}</p>
        <p className="text-xs text-muted-foreground">
          {c.otherName} · {c.number}
          {live && <> · <span className="font-medium text-foreground/80">{timeLeft(c.dueAt)}</span></>}
        </p>
      </div>
      <Badge tone={s.tone} className="hidden sm:inline-flex">{s.label}</Badge>
      <span className="w-24 text-right text-sm font-semibold">{formatPrice(c.amount)}</span>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}
