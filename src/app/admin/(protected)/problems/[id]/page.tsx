import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { ArrowLeft, ExternalLink, Star } from 'lucide-react';
import { db } from '@/lib/db';
import { solvedProblems } from '@/lib/db/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SubmitButton } from '@/components/ui/submit-button';
import { getProblemComments } from '@/lib/problems';
import { timeAgo } from '@/lib/utils';
import { deleteProblem } from '../../../actions';
import { ProblemEditor } from '../problem-editor';
import { getEditorOptions } from '../editor-options';
import { CommentRow } from '../comment-row';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditProblemPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { saved } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [[p], { subjects, tutors }, comments] = await Promise.all([
    db.select().from(solvedProblems).where(eq(solvedProblems.id, id)),
    getEditorOptions(),
    getProblemComments(id, { includeHidden: true }),
  ]);
  if (!p) notFound();

  return (
    <div className="max-w-4xl space-y-5">
      <Link href="/admin/problems" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Solved problems</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Edit solved problem</h1>
          <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <Badge tone={p.isPublished ? 'success' : 'muted'}>{p.isPublished ? 'Published' : 'Draft'}</Badge>
            <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-accent text-accent" /> {p.ratingCount ? `${p.ratingAvg.toFixed(1)} from ${p.ratingCount}` : 'No ratings'}</span>
            <span>Updated {timeAgo(p.updatedAt)}</span>
          </p>
        </div>
        {p.isPublished && <Button asChild variant="outline" size="sm"><Link href={`/solved/${p.slug}`} target="_blank"><ExternalLink className="h-4 w-4" /> View live</Link></Button>}
      </div>
      {saved && <p className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">Saved.</p>}

      <ProblemEditor
        key={p.updatedAt.toISOString()}
        subjects={subjects}
        tutors={tutors}
        values={{
          id: p.id,
          title: p.title,
          slug: p.slug,
          category: p.category,
          subjectId: p.subjectId,
          level: p.level,
          tutorId: p.tutorId,
          summary: p.summary,
          problem: p.problem,
          solution: p.solution,
          isPublished: p.isPublished,
        }}
      />

      <section>
        <h2 className="text-xl">Comments ({comments.length})</h2>
        {comments.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No comments yet.</p>
        ) : (
          <ul className="mt-3 divide-y overflow-hidden rounded-xl border bg-card shadow-soft">
            {comments.map((c) => <CommentRow key={c.id} c={{ id: c.id, body: c.body, isHidden: c.isHidden, createdAt: c.createdAt, user: c.userName }} />)}
          </ul>
        )}
      </section>

      <form action={deleteProblem} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.03] p-4">
        <input type="hidden" name="id" value={p.id} />
        <div className="text-sm text-muted-foreground">
          <p>Deleting removes the problem with all its ratings and comments. To take it offline, untick “Published” instead.</p>
          <label className="mt-2 flex items-center gap-2 text-foreground"><input type="checkbox" name="confirm" required className="h-4 w-4" /> I understand this can’t be undone</label>
        </div>
        <SubmitButton variant="destructive" size="sm">Delete permanently</SubmitButton>
      </form>
    </div>
  );
}
