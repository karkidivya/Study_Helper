import Link from 'next/link';
import { desc, eq, type SQL } from 'drizzle-orm';
import { MessageSquare, Plus, Star } from 'lucide-react';
import { db } from '@/lib/db';
import { problemComments, solvedProblems, subjects, users } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SubmitButton } from '@/components/ui/submit-button';
import { HELP_TYPES } from '@/lib/constants';
import { cn, timeAgo } from '@/lib/utils';
import { toggleProblemPublished } from '../../actions';
import { CommentRow } from './comment-row';

const VIEWS: { key: string; label: string; where?: SQL }[] = [
  { key: 'all', label: 'All' },
  { key: 'published', label: 'Published', where: eq(solvedProblems.isPublished, true) },
  { key: 'drafts', label: 'Drafts', where: eq(solvedProblems.isPublished, false) },
];

export default async function AdminProblems({ searchParams }: { searchParams: Promise<{ view?: string; deleted?: string }> }) {
  const { view = 'all', deleted } = await searchParams;
  const current = VIEWS.find((v) => v.key === view) ?? VIEWS[0];
  const [rows, comments] = await Promise.all([
    db
      .select({
        id: solvedProblems.id,
        slug: solvedProblems.slug,
        title: solvedProblems.title,
        category: solvedProblems.category,
        isPublished: solvedProblems.isPublished,
        ratingAvg: solvedProblems.ratingAvg,
        ratingCount: solvedProblems.ratingCount,
        commentCount: solvedProblems.commentCount,
        updatedAt: solvedProblems.updatedAt,
        subject: subjects.name,
        tutor: users.name,
      })
      .from(solvedProblems)
      .leftJoin(subjects, eq(subjects.id, solvedProblems.subjectId))
      .leftJoin(users, eq(users.id, solvedProblems.tutorId))
      .where(current.where)
      .orderBy(desc(solvedProblems.updatedAt))
      .limit(300),
    db
      .select({
        id: problemComments.id,
        body: problemComments.body,
        isHidden: problemComments.isHidden,
        createdAt: problemComments.createdAt,
        user: users.name,
        problemId: solvedProblems.id,
        problemTitle: solvedProblems.title,
      })
      .from(problemComments)
      .innerJoin(users, eq(users.id, problemComments.userId))
      .innerJoin(solvedProblems, eq(solvedProblems.id, problemComments.problemId))
      .orderBy(desc(problemComments.createdAt))
      .limit(15),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Solved problems</h1>
          <p className="text-sm text-muted-foreground">Worked examples shown on the public <Link href="/solved" className="underline" target="_blank">Solved problems</Link> page.</p>
        </div>
        <Button asChild><Link href="/admin/problems/new"><Plus className="h-4 w-4" /> New solved problem</Link></Button>
      </div>
      {deleted && <p className="mt-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">Problem deleted.</p>}

      <div className="mt-6 inline-flex rounded-lg border bg-card p-1">
        {VIEWS.map((v) => (
          <Link key={v.key} href={`/admin/problems?view=${v.key}`} className={cn('rounded-md px-4 py-1.5 text-sm', current.key === v.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{v.label}</Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-xl border bg-card p-8 text-center text-muted-foreground">Nothing here yet. <Link href="/admin/problems/new" className="text-primary underline">Add your first solved problem</Link>.</p>
      ) : (
        <ul className="mt-4 divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
          {rows.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/problems/${p.id}`} className="font-medium hover:text-primary">{p.title}</Link>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {HELP_TYPES[p.category].short}{p.subject ? ` · ${p.subject}` : ''}{p.tutor ? ` · by ${p.tutor}` : ''} · updated {timeAgo(p.updatedAt)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-sm"><Star className="h-4 w-4 fill-accent text-accent" /> {p.ratingCount ? `${p.ratingAvg.toFixed(1)} (${p.ratingCount})` : '—'}</span>
              <span className="inline-flex items-center gap-1 text-sm text-muted-foreground"><MessageSquare className="h-4 w-4" /> {p.commentCount}</span>
              <Badge tone={p.isPublished ? 'success' : 'muted'}>{p.isPublished ? 'Published' : 'Draft'}</Badge>
              <div className="flex gap-1.5">
                <form action={toggleProblemPublished}>
                  <input type="hidden" name="id" value={p.id} />
                  <SubmitButton size="sm" variant="outline">{p.isPublished ? 'Unpublish' : 'Publish'}</SubmitButton>
                </form>
                <Button asChild size="sm" variant="ghost"><Link href={`/admin/problems/${p.id}`}>Edit</Link></Button>
                {p.isPublished && <Button asChild size="sm" variant="ghost"><Link href={`/solved/${p.slug}`} target="_blank">View</Link></Button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-xl">Latest comments</h2>
      {comments.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No comments yet.</p>
      ) : (
        <ul className="mt-3 divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
          {comments.map((c) => <CommentRow key={c.id} c={c} showProblem />)}
        </ul>
      )}
    </>
  );
}
