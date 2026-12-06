import Link from 'next/link';
import { MessageSquare, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { excerpt } from '@/components/site/rich-text';
import { HELP_TYPES } from '@/lib/constants';
import type { ProblemCard as P } from '@/lib/problems';

export function ProblemCard({ p }: { p: P }) {
  return (
    <Link
      href={`/solved/${p.slug}`}
      className="group flex flex-col rounded-xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="primary">{HELP_TYPES[p.category].short}</Badge>
        {p.subjectName && <Badge tone="muted">{p.subjectName}</Badge>}
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-snug group-hover:text-primary">{p.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{p.summary || excerpt(p.problem)}</p>
      <div className="flex-1" />
      <div className="mt-4 flex items-center gap-4 border-t pt-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Star className="h-3.5 w-3.5 fill-accent text-accent" />
          {p.ratingCount ? <><b className="text-foreground">{p.ratingAvg.toFixed(1)}</b> ({p.ratingCount})</> : 'Not rated yet'}
        </span>
        <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> {p.commentCount}</span>
        <span className="ml-auto font-semibold text-primary">View solution →</span>
      </div>
    </Link>
  );
}
