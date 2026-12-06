import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SubjectIcon } from '@/components/site/subject-icon';
import { getSubjects } from '@/lib/queries';

export const metadata: Metadata = { title: 'Subjects', description: 'Assignment guidance in every subject: nursing, education, computing, engineering, business, humanities and more. Send us your problem and make an offer.' };

export default async function SubjectsPage() {
  const subjects = await getSubjects();
  const groups = subjects.reduce<Record<string, typeof subjects>>((a, s) => ((a[s.group] ??= []).push(s), a), {});

  return (
    <div className="container py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Subjects</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Specialist help in every subject</h1>
        <p className="mt-3 text-lg text-muted-foreground">From first-year calculus to nursing case studies and master’s theses. Pick your subject, describe your problem and tell us what you’d like to offer. Our team takes it from there.</p>
      </header>
      <div className="mt-12 space-y-12">
        {Object.entries(groups).map(([group, list]) => (
          <section key={group}>
            <h2 className="mb-5 border-b pb-3 text-2xl">{group}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((s) => (
                <Link key={s.id} href={`/post?subject=${s.slug}`} className="group flex gap-4 rounded-xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <SubjectIcon name={s.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center justify-between font-semibold">
                      {s.name} <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
                    <p className="mt-2 text-xs font-medium text-primary">Get help with {s.name} →</p>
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
