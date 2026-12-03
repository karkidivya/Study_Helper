import 'server-only';
import { and, asc, desc, eq, gte, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { helperSubjects, offers, requests, reviews, subjects, users, contracts } from '@/lib/db/schema';

/* ───────── Subjects ───────── */

export async function getSubjects() {
  return db.select().from(subjects).where(eq(subjects.isActive, true)).orderBy(asc(subjects.sortOrder), asc(subjects.name));
}

export async function getSubjectBySlug(slug: string) {
  const [s] = await db.select().from(subjects).where(eq(subjects.slug, slug)).limit(1);
  return s ?? null;
}

/** subjectId → number of approved helpers / open requests, for subject cards. */
export async function getSubjectCounts() {
  const [h, r] = await Promise.all([
    db
      .select({ subjectId: helperSubjects.subjectId, n: sql<number>`count(*)::int` })
      .from(helperSubjects)
      .innerJoin(users, eq(users.id, helperSubjects.helperId))
      .where(eq(users.helperStatus, 'approved'))
      .groupBy(helperSubjects.subjectId),
    db
      .select({ subjectId: requests.subjectId, n: sql<number>`count(*)::int` })
      .from(requests)
      .where(eq(requests.status, 'open'))
      .groupBy(requests.subjectId),
  ]);
  const helpers = new Map(h.map((x) => [x.subjectId, x.n]));
  const open = new Map(r.map((x) => [x.subjectId, x.n]));
  return { helpers, open };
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
  hourlyRate: users.hourlyRate,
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
    opts.sort === 'price_asc'
      ? [asc(users.hourlyRate)]
      : opts.sort === 'price_desc'
        ? [desc(users.hourlyRate)]
        : opts.sort === 'jobs'
          ? [desc(users.completedCount)]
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

export async function getFeaturedHelpers(limit = 6) {
  return (await searchHelpers({ perPage: limit })).rows;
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

/* ───────── Requests ───────── */

const requestCols = {
  id: requests.id,
  title: requests.title,
  description: requests.description,
  level: requests.level,
  helpType: requests.helpType,
  budgetMin: requests.budgetMin,
  budgetMax: requests.budgetMax,
  deadline: requests.deadline,
  status: requests.status,
  offerCount: requests.offerCount,
  createdAt: requests.createdAt,
  studentId: requests.studentId,
  subjectName: subjects.name,
  subjectSlug: subjects.slug,
};

export type RequestCard = Awaited<ReturnType<typeof searchRequests>>['rows'][number];

export async function searchRequests(opts: {
  q?: string;
  subject?: string;
  level?: string;
  type?: string;
  sort?: string;
  page?: number;
  perPage?: number;
}) {
  const perPage = opts.perPage ?? 10;
  const page = Math.max(1, opts.page ?? 1);
  const where: SQL[] = [eq(requests.status, 'open')];
  if (opts.q) where.push(or(ilike(requests.title, `%${opts.q}%`), ilike(requests.description, `%${opts.q}%`))!);
  if (opts.subject) where.push(eq(subjects.slug, opts.subject));
  if (opts.level) where.push(sql`${requests.level} = ${opts.level}`);
  if (opts.type) where.push(sql`${requests.helpType} = ${opts.type}`);
  const order =
    opts.sort === 'budget'
      ? [desc(requests.budgetMax)]
      : opts.sort === 'deadline'
        ? [asc(requests.deadline)]
        : opts.sort === 'fewest_offers'
          ? [asc(requests.offerCount), desc(requests.createdAt)]
          : [desc(requests.createdAt)];

  const base = db.select(requestCols).from(requests).leftJoin(subjects, eq(subjects.id, requests.subjectId));
  const [rows, [{ total }]] = await Promise.all([
    base.where(and(...where)).orderBy(...order).limit(perPage).offset((page - 1) * perPage),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(requests)
      .leftJoin(subjects, eq(subjects.id, requests.subjectId))
      .where(and(...where)),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getRequest(id: string) {
  const [r] = await db
    .select({
      ...requestCols,
      attachments: requests.attachments,
      viewCount: requests.viewCount,
      studentName: users.name,
      studentInstitution: users.institution,
      studentSince: users.createdAt,
    })
    .from(requests)
    .leftJoin(subjects, eq(subjects.id, requests.subjectId))
    .innerJoin(users, eq(users.id, requests.studentId))
    .where(eq(requests.id, id))
    .limit(1);
  return r ?? null;
}

export async function getOffersForRequest(requestId: string) {
  return db
    .select({
      id: offers.id,
      amount: offers.amount,
      deliveryDays: offers.deliveryDays,
      message: offers.message,
      status: offers.status,
      createdAt: offers.createdAt,
      helperId: users.id,
      helperName: users.name,
      helperAvatar: users.avatarUrl,
      helperHeadline: users.headline,
      ratingAvg: users.ratingAvg,
      ratingCount: users.ratingCount,
      completedCount: users.completedCount,
    })
    .from(offers)
    .innerJoin(users, eq(users.id, offers.helperId))
    .where(eq(offers.requestId, requestId))
    .orderBy(desc(users.ratingAvg), asc(offers.amount));
}

/* ───────── Site stats ───────── */

export async function getSiteStats() {
  const [[h], [c], [r], [s]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(users).where(eq(users.helperStatus, 'approved')),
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
