'use server';

import { z } from 'zod';
import { and, desc, eq, gt } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { problemComments, problemRatings, solvedProblems } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { refreshProblemStats } from '@/lib/problems';
import type { FormState } from './auth';

/** The signed-in, onboarded user and a published problem, or an error message. */
async function context(problemId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Sign in to rate or comment.' } as const;
  if (!user.termsAcceptedAt) return { error: 'Finish setting up your account first.' } as const;
  if (!z.string().uuid().safeParse(problemId).success) return { error: 'Problem not found.' } as const;
  const [p] = await db
    .select({ id: solvedProblems.id, slug: solvedProblems.slug })
    .from(solvedProblems)
    .where(and(eq(solvedProblems.id, problemId), eq(solvedProblems.isPublished, true)));
  if (!p) return { error: 'Problem not found.' } as const;
  return { user, p } as const;
}

export async function rateProblemAction(problemId: string, rating: number) {
  const ctx = await context(problemId);
  if ('error' in ctx) return { error: ctx.error };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: 'Choose 1 to 5 stars.' };
  await db
    .insert(problemRatings)
    .values({ problemId: ctx.p.id, userId: ctx.user.id, rating })
    .onConflictDoUpdate({ target: [problemRatings.problemId, problemRatings.userId], set: { rating, updatedAt: new Date() } });
  await refreshProblemStats(ctx.p.id);
  revalidatePath(`/solved/${ctx.p.slug}`);
  revalidatePath('/solved');
  return { ok: true };
}

const CommentSchema = z.object({
  problemId: z.string().uuid(),
  body: z.string().trim().min(2, 'Write a comment first').max(2000, 'Keep it under 2,000 characters'),
});

export async function addCommentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = CommentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: { body: parsed.error.issues[0].message } };
  const ctx = await context(parsed.data.problemId);
  if ('error' in ctx) return { error: ctx.error };

  // Light flood protection: one comment every 20 seconds per user.
  const [recent] = await db
    .select({ id: problemComments.id })
    .from(problemComments)
    .where(and(eq(problemComments.userId, ctx.user.id), gt(problemComments.createdAt, new Date(Date.now() - 20_000))))
    .orderBy(desc(problemComments.createdAt))
    .limit(1);
  if (recent) return { error: 'You’re commenting a little fast. Try again in a few seconds.' };

  await db.insert(problemComments).values({ problemId: ctx.p.id, userId: ctx.user.id, body: parsed.data.body });
  await refreshProblemStats(ctx.p.id);
  revalidatePath(`/solved/${ctx.p.slug}`);
  return { ok: true, message: 'Comment posted.' };
}

export async function deleteOwnCommentAction(commentId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Sign in first.' };
  if (!z.string().uuid().safeParse(commentId).success) return { error: 'Comment not found.' };
  const [c] = await db
    .delete(problemComments)
    .where(and(eq(problemComments.id, commentId), eq(problemComments.userId, user.id)))
    .returning({ problemId: problemComments.problemId });
  if (!c) return { error: 'Comment not found.' };
  await refreshProblemStats(c.problemId);
  const [p] = await db.select({ slug: solvedProblems.slug }).from(solvedProblems).where(eq(solvedProblems.id, c.problemId));
  if (p) revalidatePath(`/solved/${p.slug}`);
  return { ok: true };
}
