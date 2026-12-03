import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SubjectIcon } from '@/components/site/subject-icon';
import { getSubjectCounts, getSubjects } from '@/lib/queries';

export const metadata: Metadata = { title: 'Subjects', description: 'Find expert help across sciences, engineering, business, humanities and more.' };

export default async function SubjectsPage() {
  const [subjects, counts] = await Promise.all([getSubjects(), getSubjectCounts()]);
  const groups = subjects.reduce<Record<string, typeof subjects>>((a, s) => ((a[s.group] ??= []).push(s), a), {});

  return (
    <div className="container py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Subjects</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Expert help in every subject</h1>
        <p className="mt-3 text-lg text-muted-foreground">From +2 physics to master’s-level econometrics — browse by subject to find experts and open requests.</p>
      </header>
      <div className="mt-12 space-y-12">
        {Object.entries(groups).map(([group, list]) => (
          <section key={group}>
            <h2 className="mb-5 border-b pb-3 text-2xl">{group}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((s) => (
                <Link key={s.id} href={`/subjects/${s.slug}`} className="group flex gap-4 rounded-xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <SubjectIcon name={s.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center justify-between font-semibold">
                      {s.name} <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      <b className="text-foreground">{counts.helpers.get(s.id) ?? 0}</b> experts · <b className="text-foreground">{counts.open.get(s.id) ?? 0}</b> open requests
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
