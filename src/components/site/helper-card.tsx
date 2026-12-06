import Link from 'next/link';
import { BadgeCheck, Briefcase, GraduationCap, HandCoins } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { RatingInline } from '@/components/ui/stars';
import type { HelperCard as H } from '@/lib/queries';

export function HelperCard({ h }: { h: H }) {
  return (
    <Link
      href={`/experts/${h.id}`}
      className="group flex flex-col rounded-xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift"
    >
      <div className="flex items-start gap-3.5">
        <Avatar name={h.name} src={h.avatarUrl} size={52} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold">
            <span className="truncate group-hover:text-primary">{h.name}</span>
            <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified" />
          </p>
          <p className="line-clamp-2 text-sm text-muted-foreground">{h.headline}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {h.subjects.slice(0, 3).map((s) => (
          <span key={s.slug} className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
            {s.name}
          </span>
        ))}
        {h.subjects.length > 3 && <span className="px-1 text-xs text-muted-foreground">+{h.subjects.length - 3}</span>}
      </div>
      {h.education && (
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
          <GraduationCap className="mt-px h-3.5 w-3.5 shrink-0" />
          <span className="line-clamp-2">{h.education}{h.institution ? ` · ${h.institution}` : ''}</span>
        </p>
      )}
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <HandCoins className="h-3.5 w-3.5" /> Price: <b className="font-semibold text-foreground">Negotiable</b>
      </p>
      <div className="mt-auto flex items-center justify-between border-t pt-4 mt-4">
        <div className="flex flex-col gap-0.5">
          <RatingInline avg={h.ratingAvg} count={h.ratingCount} />
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Briefcase className="h-3 w-3" /> {h.completedCount} sessions completed
          </span>
        </div>
        {h.yearsExperience ? (
          <p className="text-right text-xs text-muted-foreground">
            <span className="block font-serif text-lg leading-none text-primary">{h.yearsExperience}+</span>
            yrs teaching
          </p>
        ) : null}
      </div>
    </Link>
  );
}
