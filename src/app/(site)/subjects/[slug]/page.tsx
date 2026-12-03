import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HelperCard } from '@/components/site/helper-card';
import { RequestCard } from '@/components/site/request-card';
import { SubjectIcon } from '@/components/site/subject-icon';
import { Faq } from '@/components/site/faq';
import { getSubjectBySlug, searchHelpers, searchRequests } from '@/lib/queries';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getSubjectBySlug((await params).slug);
  if (!s) return { title: 'Subject not found' };
  return { title: `${s.name} help from verified experts`, description: `Get ${s.name.toLowerCase()} tutoring, explanations and feedback from verified experts. ${s.description ?? ''}`.slice(0, 160) };
}

export default async function SubjectPage({ params }: Props) {
  const { slug } = await params;
  const s = await getSubjectBySlug(slug);
  if (!s || !s.isActive) notFound();
  const [helpers, open] = await Promise.all([searchHelpers({ subject: slug, perPage: 6 }), searchRequests({ subject: slug, perPage: 5 })]);

  return (
    <>
      <section className="border-b bg-secondary/40">
        <div className="container py-14">
          <Link href="/subjects" className="text-sm text-muted-foreground hover:text-foreground">← All subjects</Link>
          <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-5">
              <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lift">
                <SubjectIcon name={s.icon} className="h-7 w-7" />
              </span>
              <div>
                <p className="eyebrow">{s.group}</p>
                <h1 className="mt-1 text-4xl sm:text-5xl">{s.name} help</h1>
                <p className="mt-2 max-w-xl text-muted-foreground">{s.description}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button asChild size="lg" variant="accent"><Link href={`/post?subject=${s.slug}`}>Get {s.name} help</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-14">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-3xl">{s.name} experts <span className="text-muted-foreground">({helpers.total})</span></h2>
          {helpers.total > 6 && <Link href={`/experts?subject=${s.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary">See all <ArrowRight className="h-4 w-4" /></Link>}
        </div>
        {helpers.rows.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{helpers.rows.map((h) => <HelperCard key={h.id} h={h} />)}</div>
        ) : (
          <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">We’re onboarding {s.name} experts now. Post your request and we’ll match you.</p>
        )}
      </section>

      {open.rows.length > 0 && (
        <section className="container pb-14">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="text-3xl">Open {s.name} requests</h2>
            <Link href={`/requests?subject=${s.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary">Browse all <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="space-y-3">{open.rows.map((r) => <RequestCard key={r.id} r={r} />)}</div>
        </section>
      )}

      <section className="container max-w-3xl pb-6">
        <h2 className="mb-6 text-center text-3xl">Common questions</h2>
        <Faq />
      </section>
    </>
  );
}
