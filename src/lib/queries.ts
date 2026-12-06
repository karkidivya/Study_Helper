import 'server-only';
import { and, asc, desc, eq, gte, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { helperSubjects, requests, reviews, subjects, users, contracts } from '@/lib/db/schema';

/* ───────── Subjects ───────── */

export async function getSubjects() {
  return db.select().from(subjects).where(eq(subjects.isActive, true)).orderBy(asc(subjects.sortOrder), asc(subjects.name));
}

export async function getSubjectBySlug(slug: string) {
  const [s] = await db.select().from(subjects).where(eq(subjects.slug, slug)).limit(1);
  return s ?? null;
}

/* ───────── Helpers (experts) ───────── */

const helperCols = {
  id: users.id,
  name: users.name,
  avatarUrl: users.avatarUrl,
  headline: users.headline,
  bio: users.bio,
  education: users.education,
  institution: users.institution,
  ratingAvg: users.ratingAvg,
  ratingCount: users.ratingCount,
  completedCount: users.completedCount,
  yearsExperience: users.yearsExperience,
  languages: users.languages,
  lastSeenAt: users.lastSeenAt,
  createdAt: users.createdAt,
};

export type HelperCard = Awaited<ReturnType<typeof searchHelpers>>['rows'][number];

async function attachSubjects<T extends { id: string }>(rows: T[]) {
  if (!rows.length) return rows.map((r) => ({ ...r, subjects: [] as { name: string; slug: string }[] }));
  const links = await db
    .select({ helperId: helperSubjects.helperId, name: subjects.name, slug: subjects.slug })
    .from(helperSubjects)
    .innerJoin(subjects, eq(subjects.id, helperSubjects.subjectId))
    .where(inArray(helperSubjects.helperId, rows.map((r) => r.id)));
  return rows.map((r) => ({
    ...r,
    subjects: links.filter((l) => l.helperId === r.id).map(({ name, slug }) => ({ name, slug })),
  }));
}

export async function searchHelpers(opts: {
  q?: string;
  subject?: string;
  minRating?: number;
  sort?: string;
  page?: number;
  perPage?: number;
}) {
  const perPage = opts.perPage ?? 12;
  const page = Math.max(1, opts.page ?? 1);
  const where: SQL[] = [eq(users.helperStatus, 'approved'), eq(users.isSuspended, false)];
  if (opts.q) {
    const like = `%${opts.q}%`;
    where.push(or(ilike(users.name, like), ilike(users.headline, like), ilike(users.bio, like))!);
  }
  if (opts.minRating) where.push(gte(users.ratingAvg, opts.minRating));
  if (opts.subject) {
    where.push(
      sql`exists (select 1 from ${helperSubjects} hs join ${subjects} s on s.id = hs.subject_id
                  where hs.helper_id = ${users.id} and s.slug = ${opts.subject})`
    );
  }
  const order =
    opts.sort === 'jobs'
      ? [desc(users.completedCount)]
      : opts.sort === 'experience'
        ? [desc(users.yearsExperience)]
        : [desc(users.ratingAvg), desc(users.ratingCount)];

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(helperCols)
      .from(users)
      .where(and(...where))
      .orderBy(...order)
      .limit(perPage)
      .offset((page - 1) * perPage),
    db.select({ total: sql<number>`count(*)::int` }).from(users).where(and(...where)),
  ]);
  return { rows: await attachSubjects(rows), total, page, pages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getHelper(id: string) {
  const [h] = await db
    .select({ ...helperCols, helperStatus: users.helperStatus })
    .from(users)
    .where(and(eq(users.id, id), eq(users.isSuspended, false)))
    .limit(1);
  if (!h || h.helperStatus !== 'approved') return null;
  const [withSubjects] = await attachSubjects([h]);
  const helperReviews = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      studentName: users.name,
      requestTitle: requests.title,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.studentId))
    .innerJoin(contracts, eq(contracts.id, reviews.contractId))
    .innerJoin(requests, eq(requests.id, contracts.requestId))
    .where(eq(reviews.helperId, id))
    .orderBy(desc(reviews.createdAt))
    .limit(20);
  return { ...withSubjects, reviews: helperReviews };
}

/* ───────── Site stats ───────── */

export async function getSiteStats() {
  const [[h], [c], [r], [s]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(users).where(and(eq(users.helperStatus, 'approved'), eq(users.isSuspended, false))),
    db.select({ n: sql<number>`count(*)::int` }).from(contracts).where(eq(contracts.status, 'completed')),
    db.select({ avg: sql<number>`coalesce(avg(${reviews.rating}), 0)::float` }).from(reviews),
    db.select({ n: sql<number>`count(*)::int` }).from(subjects).where(eq(subjects.isActive, true)),
  ]);
  return { helpers: h.n, completed: c.n, avgRating: r.avg, subjects: s.n };
}

export async function getRecentReviews(limit = 6) {
  return db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      studentName: users.name,
      helperId: reviews.helperId,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.studentId))
    .where(gte(reviews.rating, 4))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}
