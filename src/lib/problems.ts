import 'server-only';
import { and, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { problemComments, problemRatings, solvedProblems, subjects, users } from '@/lib/db/schema';
import type { HelpType } from '@/lib/constants';

/* Public reads for the Solved problems section. Only published problems are visible. */

const cardCols = {
  id: solvedProblems.id,
  slug: solvedProblems.slug,
  title: solvedProblems.title,
  category: solvedProblems.category,
  level: solvedProblems.level,
  summary: solvedProblems.summary,
  problem: solvedProblems.problem,
  ratingAvg: solvedProblems.ratingAvg,
  ratingCount: solvedProblems.ratingCount,
  commentCount: solvedProblems.commentCount,
  publishedAt: solvedProblems.publishedAt,
  subjectName: subjects.name,
  subjectSlug: subjects.slug,
};

export type ProblemCard = Awaited<ReturnType<typeof listProblems>>['rows'][number];

export async function listProblems(opts: { q?: string; category?: HelpType; subject?: string; sort?: string; page?: number; perPage?: number }) {
  const perPage = opts.perPage ?? 12;
  const page = Math.max(1, opts.page ?? 1);
  const where: SQL[] = [eq(solvedProblems.isPublished, true)];
  if (opts.category) where.push(eq(solvedProblems.category, opts.category));
  if (opts.subject) where.push(eq(subjects.slug, opts.subject));
  if (opts.q) {
    const like = `%${opts.q}%`;
    where.push(or(ilike(solvedProblems.title, like), ilike(solvedProblems.summary, like), ilike(solvedProblems.problem, like))!);
  }
  const order =
    opts.sort === 'rated'
      ? [desc(solvedProblems.ratingAvg), desc(solvedProblems.ratingCount)]
      : opts.sort === 'discussed'
        ? [desc(solvedProblems.commentCount)]
        : [desc(solvedProblems.publishedAt)];

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(cardCols)
      .from(solvedProblems)
      .leftJoin(subjects, eq(subjects.id, solvedProblems.subjectId))
      .where(and(...where))
      .orderBy(...order)
      .limit(perPage)
      .offset((page - 1) * perPage),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(solvedProblems)
      .leftJoin(subjects, eq(subjects.id, solvedProblems.subjectId))
      .where(and(...where)),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / perPage)) };
}

/** category → number of published problems, for the filter chips. */
export async function getProblemCategoryCounts() {
  const rows = await db
    .select({ category: solvedProblems.category, n: sql<number>`count(*)::int` })
    .from(solvedProblems)
    .where(eq(solvedProblems.isPublished, true))
    .groupBy(solvedProblems.category);
  return new Map(rows.map((r) => [r.category, r.n]));
}

export async function getPublishedProblem(slug: string) {
  const [p] = await db
    .select({
      ...cardCols,
      solution: solvedProblems.solution,
      updatedAt: solvedProblems.updatedAt,
    })
    .from(solvedProblems)
    .leftJoin(subjects, eq(subjects.id, solvedProblems.subjectId))
    .where(and(eq(solvedProblems.slug, slug), eq(solvedProblems.isPublished, true)))
    .limit(1);
  return p ?? null;
}

export async function getProblemComments(problemId: string, opts: { includeHidden?: boolean } = {}) {
  const where = [eq(problemComments.problemId, problemId)];
  if (!opts.includeHidden) where.push(eq(problemComments.isHidden, false));
  return db
    .select({
      id: problemComments.id,
      body: problemComments.body,
      isHidden: problemComments.isHidden,
      createdAt: problemComments.createdAt,
      userId: problemComments.userId,
      userName: users.name,
      userAvatar: users.avatarUrl,
      userRole: users.role,
      rating: problemRatings.rating,
    })
    .from(problemComments)
    .innerJoin(users, eq(users.id, problemComments.userId))
    .leftJoin(problemRatings, and(eq(problemRatings.problemId, problemComments.problemId), eq(problemRatings.userId, problemComments.userId)))
    .where(and(...where))
    .orderBy(desc(problemComments.createdAt))
    .limit(200);
}

export async function getUserRating(problemId: string, userId: string) {
  const [r] = await db
    .select({ rating: problemRatings.rating })
    .from(problemRatings)
    .where(and(eq(problemRatings.problemId, problemId), eq(problemRatings.userId, userId)));
  return r?.rating ?? 0;
}

/** Other published problems in the same category, for "More like this". */
export async function getRelatedProblems(problemId: string, category: HelpType, limit = 3) {
  return db
    .select(cardCols)
    .from(solvedProblems)
    .leftJoin(subjects, eq(subjects.id, solvedProblems.subjectId))
    .where(and(eq(solvedProblems.isPublished, true), eq(solvedProblems.category, category), sql`${solvedProblems.id} <> ${problemId}`))
    .orderBy(desc(solvedProblems.ratingAvg), desc(solvedProblems.publishedAt))
    .limit(limit);
}

/** Recalculates the denormalised rating and comment counts. Safe to call any time (idempotent). */
export async function refreshProblemStats(problemId: string) {
  await db.execute(sql`
    update ${solvedProblems} p set
      rating_avg = coalesce((select avg(r.rating) from ${problemRatings} r where r.problem_id = p.id), 0),
      rating_count = (select count(*) from ${problemRatings} r where r.problem_id = p.id),
      comment_count = (select count(*) from ${problemComments} c where c.problem_id = p.id and not c.is_hidden)
    where p.id = ${problemId}`);
}
