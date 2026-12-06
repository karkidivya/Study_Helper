'use server';

import { z } from 'zod';
import { and, eq, ne, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { contracts, helperSubjects, inquiries, messages, problemComments, quotes, requests, solvedProblems, subjects, users } from '@/lib/db/schema';
import { isAdmin, signInAdmin, signOutAdmin } from '@/lib/auth';
import { acceptQuote } from '@/lib/engagements';
import { notify } from '@/lib/notify';
import { HELP_TYPES, LEVELS, MAX_PRICE, MIN_PRICE, NEGOTIATING, type HelpType, type Level } from '@/lib/constants';
import { refreshProblemStats } from '@/lib/problems';
import type { FormState } from '@/lib/actions/auth';
import { firstName, formatPrice, slugify, toMinor } from '@/lib/utils';

async function guard() {
  if (!(await isAdmin())) redirect('/admin/login');
}

export async function adminLogin(formData: FormData) {
  const pw = String(formData.get('password') || '');
  if (!process.env.ADMIN_PASSWORD || pw !== process.env.ADMIN_PASSWORD) redirect('/admin/login?error=1');
  await signInAdmin();
  redirect('/admin');
}

export async function adminLogout() {
  await signOutAdmin();
  redirect('/admin/login');
}

const requestPath = (id: string) => `/admin/requests/${id}`;

/* ───────── Quotes & negotiation ───────── */

const QuoteSchema = z.object({
  requestId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  turnaroundDays: z.coerce.number().int().min(1).max(60),
  note: z.string().trim().max(1500).optional().transform((v) => v || null),
});

/** Sends a quote — the first one, a reply to a counter-offer, or a revised quote. */
export async function sendQuote(formData: FormData) {
  await guard();
  const d = QuoteSchema.parse(Object.fromEntries(formData));
  const [r] = await db.select().from(requests).where(eq(requests.id, d.requestId));
  if (!r || !NEGOTIATING.includes(r.status)) return;
  if (d.amount < MIN_PRICE[r.currency]) redirect(`${requestPath(r.id)}?error=min`);
  if (d.amount > MAX_PRICE[r.currency]) redirect(`${requestPath(r.id)}?error=max`);

  // Whatever is still open (the student's counter, or our own earlier quote) is now answered.
  await db
    .update(quotes)
    .set({ status: 'countered', respondedAt: new Date() })
    .where(and(eq(quotes.requestId, r.id), eq(quotes.status, 'pending')));
  await db.insert(quotes).values({
    requestId: r.id,
    author: 'team',
    amount: toMinor(d.amount),
    turnaroundDays: d.turnaroundDays,
    note: d.note,
  });
  await db.update(requests).set({ status: 'quoted', updatedAt: new Date() }).where(eq(requests.id, r.id));

  const price = formatPrice(toMinor(d.amount), r.currency);
  await notify(r.studentId, {
    title: r.status === 'submitted' ? `Your quote is ready: ${price}` : `We’ve replied to your offer: ${price}`,
    body: `For “${r.title.slice(0, 60)}”. Accept it to get started, or make a counter-offer.`,
    href: `/dashboard/requests/${r.id}`,
  });
  revalidatePath('/admin', 'layout');
  redirect(requestPath(r.id));
}

/** Accepts the student's counter-offer as the final price. */
export async function acceptCounter(formData: FormData) {
  await guard();
  const quoteId = z.string().uuid().parse(formData.get('quoteId'));
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId));
  if (!q || q.author !== 'student' || q.status !== 'pending') return;
  const [r] = await db.select().from(requests).where(eq(requests.id, q.requestId));
  // The student's opening offer (status 'submitted') or a later counter-offer.
  if (!r || !['submitted', 'countered'].includes(r.status)) return;
  await acceptQuote(q, r, 'team');
  revalidatePath('/admin', 'layout');
  redirect(requestPath(r.id));
}

/** Declines a request — out of scope, or against the Academic Integrity Policy. */
export async function declineRequest(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get('id'));
  const reason = z.string().trim().min(10).max(1000).parse(formData.get('reason'));
  const [r] = await db.select().from(requests).where(eq(requests.id, id));
  if (!r || !NEGOTIATING.includes(r.status)) return;
  await db.update(requests).set({ status: 'declined', declineReason: reason, updatedAt: new Date() }).where(eq(requests.id, id));
  await db
    .update(quotes)
    .set({ status: 'rejected', respondedAt: new Date() })
    .where(and(eq(quotes.requestId, id), eq(quotes.status, 'pending')));
  await notify(r.studentId, { title: 'We can’t take on this request', body: reason.slice(0, 160), href: `/dashboard/requests/${id}` });
  revalidatePath('/admin', 'layout');
  redirect(requestPath(id));
}

/* ───────── Engagements: tutor assignment & disputes ───────── */

export async function assignTutor(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get('id'));
  const helperId = z.string().uuid().parse(formData.get('helperId'));
  const [c] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!c || !['awaiting_tutor', 'active', 'revision', 'delivered'].includes(c.status)) return;
  if (c.helperId === helperId) return;
  const [tutor] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(and(eq(users.id, helperId), eq(users.role, 'helper'), eq(users.helperStatus, 'approved'), eq(users.isSuspended, false)));
  if (!tutor) return;
  const [req] = await db.select({ title: requests.title }).from(requests).where(eq(requests.id, c.requestId));

  const previous = c.helperId;
  await db
    .update(contracts)
    .set({
      helperId: tutor.id,
      assignedAt: new Date(),
      ...(c.status === 'awaiting_tutor' ? { status: 'active' as const } : {}),
      updatedAt: new Date(),
    })
    .where(eq(contracts.id, c.id));
  await db.insert(messages).values({
    contractId: c.id,
    kind: 'system',
    body: previous ? `${tutor.name} has taken over as your tutor.` : `${tutor.name} has been assigned as your tutor and can see this conversation.`,
  });
  const href = `/dashboard/contracts/${c.id}`;
  await notify(tutor.id, { title: 'New job assigned to you', body: `“${req?.title.slice(0, 80) ?? c.number}”. Introduce yourself in the workspace.`, href });
  await notify(c.studentId, { title: `${firstName(tutor.name)} is your tutor 🎓`, body: 'Say hello and share anything that will help them prepare.', href });
  if (previous) await notify(previous, { title: 'A job was reassigned', body: `${c.number} has been moved to another tutor.`, href: '/dashboard/contracts' });
  revalidatePath('/admin', 'layout');
}

export async function resolveDispute(formData: FormData) {
  await guard();
  const id = String(formData.get('id'));
  const outcome = z.enum(['complete', 'cancel']).parse(formData.get('outcome'));
  const [c] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!c || c.status !== 'disputed') return;
  if (outcome === 'complete') {
    await db.update(contracts).set({ status: 'completed', completedAt: new Date(), updatedAt: new Date() }).where(eq(contracts.id, id));
    await db.update(requests).set({ status: 'completed' }).where(eq(requests.id, c.requestId));
    if (c.helperId) await db.update(users).set({ completedCount: sql`${users.completedCount} + 1` }).where(eq(users.id, c.helperId));
  } else {
    await db.update(contracts).set({ status: 'cancelled', updatedAt: new Date() }).where(eq(contracts.id, id));
    await db.update(requests).set({ status: 'cancelled' }).where(eq(requests.id, c.requestId));
  }
  const text = outcome === 'complete'
    ? 'Dispute resolved: the job has been marked complete.'
    : 'Dispute resolved: the job has been cancelled and nothing is owed.';
  await db.insert(messages).values({ contractId: c.id, kind: 'system', body: text });
  for (const uid of [c.studentId, c.helperId]) {
    if (uid) await notify(uid, { title: 'Dispute resolved', body: text, href: `/dashboard/contracts/${c.id}` });
  }
  revalidatePath('/admin', 'layout');
}

/* ───────── Tutors & users ───────── */

const TutorSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(), // the Google account they will sign in with
  headline: z.string().trim().min(10).max(100),
  subjectIds: z.array(z.string().uuid()).min(1).max(8),
});

export async function createTutor(formData: FormData) {
  await guard();
  const parsed = TutorSchema.safeParse({ ...Object.fromEntries(formData), subjectIds: formData.getAll('subjectIds') });
  if (!parsed.success) redirect('/admin/tutors?error=invalid');
  const d = parsed.data;
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email));
  if (exists) redirect('/admin/tutors?error=exists');
  const [t] = await db
    .insert(users)
    .values({ name: d.name, email: d.email, role: 'helper', helperStatus: 'approved', headline: d.headline })
    .returning({ id: users.id });
  await db.insert(helperSubjects).values(d.subjectIds.map((subjectId) => ({ helperId: t.id, subjectId })));
  await notify(t.id, {
    title: 'Welcome to the team 👋',
    body: 'Complete your public profile (bio, education, photo) so students can get to know you.',
    href: '/dashboard/settings',
    email: false,
  });
  revalidatePath('/admin/tutors');
  redirect('/admin/tutors?created=1');
}

/** Hides a tutor from the public site and assignment lists (or brings them back). */
export async function toggleTutorListed(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get('id'));
  await db
    .update(users)
    .set({ helperStatus: sql`case when ${users.helperStatus} = 'approved' then 'none'::helper_status else 'approved'::helper_status end`, updatedAt: new Date() })
    .where(and(eq(users.id, id), eq(users.role, 'helper')));
  revalidatePath('/admin/tutors');
}

export async function toggleSuspend(formData: FormData) {
  await guard();
  const id = String(formData.get('id'));
  await db.update(users).set({ isSuspended: sql`not ${users.isSuspended}` }).where(eq(users.id, id));
  revalidatePath('/admin/users');
}

/* ───────── Subjects ───────── */

const SubjectSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  name: z.string().trim().min(2).max(60),
  group: z.string().trim().min(2).max(40),
  icon: z.string().trim().min(2).max(30),
  description: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().default(0),
});

export async function saveSubject(formData: FormData) {
  await guard();
  const d = SubjectSchema.parse(Object.fromEntries(formData));
  const values = { name: d.name, group: d.group, icon: d.icon, description: d.description || null, sortOrder: d.sortOrder };
  if (d.id) await db.update(subjects).set(values).where(eq(subjects.id, d.id));
  else await db.insert(subjects).values({ ...values, slug: slugify(d.name) });
  revalidatePath('/admin/subjects');
}

export async function toggleSubject(formData: FormData) {
  await guard();
  await db.update(subjects).set({ isActive: sql`not ${subjects.isActive}` }).where(eq(subjects.id, String(formData.get('id'))));
  revalidatePath('/admin/subjects');
}

export async function resolveInquiry(formData: FormData) {
  await guard();
  await db.update(inquiries).set({ isResolved: true }).where(eq(inquiries.id, String(formData.get('id'))));
  revalidatePath('/admin/inquiries');
}

/* ───────── Solved problems (public worked examples) ───────── */

const optionalUuid = z
  .string()
  .optional()
  .transform((v) => v || null)
  .pipe(z.string().uuid().nullable());

const ProblemSchema = z.object({
  id: optionalUuid,
  title: z.string().trim().min(8, 'Give it a clear title (8+ characters)').max(160),
  slug: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => v || ''),
  category: z.enum(Object.keys(HELP_TYPES) as [HelpType, ...HelpType[]]),
  subjectId: optionalUuid,
  level: z.enum(Object.keys(LEVELS) as [Level, ...Level[]]),
  tutorId: optionalUuid,
  summary: z.string().trim().max(300, 'Keep the summary under 300 characters').optional().transform((v) => v || null),
  problem: z.string().trim().min(20, 'Describe the problem (20+ characters)').max(20000),
  solution: z.string().trim().min(20, 'Write the solution (20+ characters)').max(50000),
  isPublished: z.literal('on').optional(),
});

/** Creates or updates a solved problem. Redirects to its edit page on success. */
export async function saveProblem(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await isAdmin())) redirect('/admin/login');
  const parsed = ProblemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: 'Please fix the highlighted fields.', fieldErrors };
  }
  const d = parsed.data;
  const slug = slugify(d.slug || d.title).slice(0, 100).replace(/-+$/, '') || 'problem';
  const clash = await db
    .select({ id: solvedProblems.id })
    .from(solvedProblems)
    .where(d.id ? and(eq(solvedProblems.slug, slug), ne(solvedProblems.id, d.id)) : eq(solvedProblems.slug, slug));
  if (clash.length) return { fieldErrors: { slug: 'Another problem already uses this URL. Change the slug.' }, error: 'Please fix the highlighted fields.' };

  const publish = d.isPublished === 'on';
  const values = {
    title: d.title,
    slug,
    category: d.category,
    subjectId: d.subjectId,
    level: d.level,
    tutorId: d.tutorId,
    summary: d.summary,
    problem: d.problem,
    solution: d.solution,
    isPublished: publish,
    updatedAt: new Date(),
  };

  let id = d.id;
  if (id) {
    const [row] = await db
      .update(solvedProblems)
      .set({ ...values, publishedAt: publish ? sql`coalesce(${solvedProblems.publishedAt}, now())` : undefined })
      .where(eq(solvedProblems.id, id))
      .returning({ id: solvedProblems.id });
    if (!row) return { error: 'This problem no longer exists.' };
  } else {
    const [row] = await db
      .insert(solvedProblems)
      .values({ ...values, publishedAt: publish ? new Date() : null })
      .returning({ id: solvedProblems.id });
    id = row.id;
  }
  revalidatePath('/solved', 'layout');
  revalidatePath('/admin/problems', 'layout');
  redirect(`/admin/problems/${id}?saved=1`);
}

export async function toggleProblemPublished(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get('id'));
  await db
    .update(solvedProblems)
    .set({
      isPublished: sql`not ${solvedProblems.isPublished}`,
      publishedAt: sql`coalesce(${solvedProblems.publishedAt}, now())`,
      updatedAt: new Date(),
    })
    .where(eq(solvedProblems.id, id));
  revalidatePath('/solved', 'layout');
  revalidatePath('/admin/problems', 'layout');
}

export async function deleteProblem(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get('id'));
  await db.delete(solvedProblems).where(eq(solvedProblems.id, id)); // ratings & comments cascade
  revalidatePath('/solved', 'layout');
  revalidatePath('/admin/problems', 'layout');
  redirect('/admin/problems?deleted=1');
}

/** Hides or shows a comment (hidden comments stay in the admin view only). */
export async function toggleCommentHidden(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get('id'));
  const [c] = await db
    .update(problemComments)
    .set({ isHidden: sql`not ${problemComments.isHidden}` })
    .where(eq(problemComments.id, id))
    .returning({ problemId: problemComments.problemId });
  if (c) await refreshProblemStats(c.problemId);
  revalidatePath('/solved', 'layout');
  revalidatePath('/admin/problems', 'layout');
}

export async function deleteComment(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get('id'));
  const [c] = await db.delete(problemComments).where(eq(problemComments.id, id)).returning({ problemId: problemComments.problemId });
  if (c) await refreshProblemStats(c.problemId);
  revalidatePath('/solved', 'layout');
  revalidatePath('/admin/problems', 'layout');
}
