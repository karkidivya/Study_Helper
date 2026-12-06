import Link from 'next/link';
import { EyeOff, Trash2 } from 'lucide-react';
import { SubmitButton } from '@/components/ui/submit-button';
import { cn, timeAgo } from '@/lib/utils';
import { deleteComment, toggleCommentHidden } from '../../actions';

/** A comment with admin moderation buttons (hide / show / delete). */
export function CommentRow({
  c,
  showProblem = false,
}: {
  c: { id: string; body: string; isHidden: boolean; createdAt: Date; user: string; problemId?: string; problemTitle?: string };
  showProblem?: boolean;
}) {
  return (
    <li className={cn('flex flex-wrap items-start gap-3 px-5 py-3 text-sm', c.isHidden && 'bg-secondary/50')}>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">
          <b className="text-foreground">{c.user}</b> · {timeAgo(c.createdAt)}
          {showProblem && c.problemId && <> · on <Link href={`/admin/problems/${c.problemId}`} className="underline">{c.problemTitle}</Link></>}
          {c.isHidden && <> · <span className="inline-flex items-center gap-1 font-semibold"><EyeOff className="h-3 w-3" /> hidden</span></>}
        </p>
        <p className={cn('mt-1 whitespace-pre-line', c.isHidden && 'text-muted-foreground line-through')}>{c.body}</p>
      </div>
      <div className="flex gap-1.5">
        <form action={toggleCommentHidden}>
          <input type="hidden" name="id" value={c.id} />
          <SubmitButton size="sm" variant="outline">{c.isHidden ? 'Show' : 'Hide'}</SubmitButton>
        </form>
        <form action={deleteComment}>
          <input type="hidden" name="id" value={c.id} />
          <SubmitButton size="sm" variant="ghost" className="text-destructive" aria-label="Delete comment"><Trash2 className="h-4 w-4" /></SubmitButton>
        </form>
      </div>
    </li>
  );
}
