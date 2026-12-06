import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BadgeCheck, Lightbulb, MessageSquare, PenSquare, Star } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Stars } from '@/components/ui/stars';
import { ProblemCard } from '@/components/site/problem-card';
import { RichText, excerpt } from '@/components/site/rich-text';
import { CommentForm, DeleteCommentButton, RateProblem } from '@/components/site/problem-interactions';
import { getCurrentUser } from '@/lib/auth';
import { getProblemComments, getPublishedProblem, getRelatedProblems, getUserRating } from '@/lib/problems';
import { HELP_TYPES, LEVELS } from '@/lib/constants';
import { firstName, formatDate, plural, timeAgo } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublishedProblem((await params).slug);
  if (!p) return { title: 'Problem not found' };
  return { title: p.title, description: p.summary || excerpt(p.problem, 160) };
}

export default async function SolvedProblemPage({ params }: Props) {
  const { slug } = await params;
  const p = await getPublishedProblem(slug);
  if (!p) notFound();
  const user = await getCurrentUser();
  const canInteract = !!user?.termsAcceptedAt;
  const [comments, myRating, related] = await Promise.all([
    getProblemComments(p.id),
    user ? getUserRating(p.id, user.id) : Promise.resolve(0),
    getRelatedProblems(p.id, p.category),
  ]);
  const loginHref = canInteract ? null : user ? `/welcome?next=/solved/${p.slug}` : `/login?next=/solved/${p.slug}`;
  const helpHref = `/post?type=${p.category}${p.subjectSlug ? `&subject=${p.subjectSlug}` : ''}`;

  return (
    <div className="container py-10">
      <Link href="/solved" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Solved problems
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/solved?type=${p.category}`}><Badge tone="primary">{HELP_TYPES[p.category].label}</Badge></Link>
              {p.subjectName && <Badge tone="muted">{p.subjectName}</Badge>}
              <Badge>{LEVELS[p.level]}</Badge>
            </div>
            <h1 className="mt-4 text-balance text-3xl sm:text-4xl">{p.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>Solved by <b className="text-foreground">the StudyBridge team</b></span>
              {p.publishedAt && <span>{formatDate(p.publishedAt)}</span>}
              <span className="inline-flex items-center gap-1.5">
                {p.ratingCount ? <><Stars value={p.ratingAvg} /> <b className="text-foreground">{p.ratingAvg.toFixed(1)}</b> ({plural(p.ratingCount, 'rating')})</> : <><Star className="h-4 w-4" /> No ratings yet</>}
              </span>
              <a href="#comments" className="inline-flex items-center gap-1 hover:text-foreground"><MessageSquare className="h-4 w-4" /> {plural(p.commentCount, 'comment')}</a>
            </div>
          </header>

          <section className="rounded-xl border bg-card p-6 shadow-soft">
            <h2 className="eyebrow">The problem</h2>
            <RichText text={p.problem} className="mt-3" />
          </section>

          <section className="rounded-xl border border-success/25 bg-card p-6 shadow-soft">
            <h2 className="eyebrow !text-success">Worked solution</h2>
            <RichText text={p.solution} className="mt-3" />
          </section>

          <section className="rounded-xl border bg-card p-6 shadow-soft">
            <h2 className="text-xl">Was this solution helpful?</h2>
            <div className="mt-3">
              <RateProblem problemId={p.id} initial={myRating} loginHref={loginHref} />
            </div>
          </section>

          <section id="comments" className="scroll-mt-24 rounded-xl border bg-card p-6 shadow-soft">
            <h2 className="text-xl">Discussion <span className="text-base text-muted-foreground">({comments.length})</span></h2>
            {canInteract && <div className="mt-4"><CommentForm problemId={p.id} /></div>}
            {comments.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No comments yet. Ask a question about any step.</p>
            ) : (
              <ul className="mt-5 divide-y">
                {comments.map((c) => (
                  <li key={c.id} className="flex gap-3 py-4 first:pt-0">
                    <Avatar name={c.userName} src={c.userAvatar} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 text-sm">
                        <b>{firstName(c.userName)} {c.userName.split(' ').slice(-1)[0]?.[0] ?? ''}.</b>
                        {c.userRole === 'helper' && <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary"><BadgeCheck className="h-3.5 w-3.5" /> Tutor</span>}
                        {c.rating ? <Stars value={c.rating} size={12} /> : null}
                        <span className="text-xs text-muted-foreground">{timeAgo(c.createdAt)}</span>
                        {user?.id === c.userId && <span className="ml-auto"><DeleteCommentButton commentId={c.id} /></span>}
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{c.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border bg-primary p-6 text-primary-foreground shadow-soft">
            <p className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4 text-accent" /> Stuck on something similar?</p>
            <p className="mt-2 text-sm text-primary-foreground/75">
              Send us your own problem and what you’d like to offer. The price is always negotiable, and our team walks you through it step by step.
            </p>
            <Button asChild variant="accent" className="mt-4 w-full"><Link href={helpHref}><PenSquare className="h-4 w-4" /> Get help with my problem</Link></Button>
          </div>
          <p className="rounded-xl border bg-secondary/40 p-4 text-xs leading-relaxed text-muted-foreground">
            A worked example for learning. Use it to understand the method, then write your own assignment yourself. See our <Link href="/integrity" className="underline">Academic Integrity Policy</Link>.
          </p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-2xl">More {HELP_TYPES[p.category].short.toLowerCase()} problems</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <ProblemCard key={r.id} p={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
