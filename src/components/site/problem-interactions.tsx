'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { addCommentAction, deleteOwnCommentAction, rateProblemAction } from '@/lib/actions/problems';
import { Textarea } from '@/components/ui/input';
import { SubmitButton } from '@/components/ui/submit-button';
import { cn } from '@/lib/utils';

const LABELS = ['', 'Not helpful', 'Somewhat helpful', 'Helpful', 'Very helpful', 'Excellent'];

/** "Was this helpful?" star rating. Signed-out visitors get a sign-in link instead. */
export function RateProblem({ problemId, initial, loginHref }: { problemId: string; initial: number; loginHref: string | null }) {
  const [rating, setRating] = useState(initial);
  const [hover, setHover] = useState(0);
  const [pending, start] = useTransition();
  const router = useRouter();
  const shown = hover || rating;

  if (loginHref) {
    return (
      <p className="text-sm text-muted-foreground">
        <Link href={loginHref} className="font-semibold text-primary underline underline-offset-2">Sign in</Link> to rate this solution and join the discussion.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            disabled={pending}
            aria-label={`Rate ${i} star${i > 1 ? 's' : ''}`}
            aria-pressed={rating === i}
            onMouseEnter={() => setHover(i)}
            onClick={() =>
              start(async () => {
                const prev = rating;
                setRating(i);
                const r = await rateProblemAction(problemId, i);
                if (r?.error) {
                  setRating(prev);
                  toast.error(r.error);
                } else {
                  toast.success(prev ? 'Rating updated' : 'Thanks for rating!');
                  router.refresh();
                }
              })
            }
            className="p-0.5 disabled:opacity-60"
          >
            <Star className={cn('h-7 w-7 transition-colors', i <= shown ? 'fill-accent text-accent' : 'fill-muted text-muted-foreground/40')} />
          </button>
        ))}
      </div>
      <span className="text-sm text-muted-foreground">{shown ? LABELS[shown] : 'Tap a star'}{rating && !hover ? ' · your rating' : ''}</span>
    </div>
  );
}

export function CommentForm({ problemId }: { problemId: string }) {
  const [state, action] = useActionState(addCommentAction, undefined);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message);
      router.refresh();
    } else if (state?.error) toast.error(state.error);
  }, [state, router]);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="problemId" value={problemId} />
      <label htmlFor="comment-body" className="sr-only">Your comment</label>
      <Textarea id="comment-body" name="body" rows={3} maxLength={2000} placeholder="Ask a question about a step, suggest another approach, or say what helped…" />
      {state?.fieldErrors?.body && <p className="text-xs text-destructive">{state.fieldErrors.body}</p>}
      <div className="flex justify-end">
        <SubmitButton size="sm" pendingText="Posting…">Post comment</SubmitButton>
      </div>
    </form>
  );
}

export function DeleteCommentButton({ commentId }: { commentId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm('Delete your comment?')) return;
        start(async () => {
          const r = await deleteOwnCommentAction(commentId);
          if (r?.error) toast.error(r.error);
          else router.refresh();
        });
      }}
      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
    >
      <Trash2 className="h-3.5 w-3.5" /> Delete
    </button>
  );
}
