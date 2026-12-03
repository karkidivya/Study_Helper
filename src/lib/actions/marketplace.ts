'use server';

import { z } from 'zod';
import { and, eq, ne, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { contracts, messages, offers, requests, users, type Attachment } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { contractNumber, formatPrice, serviceFeeFor, toPaisa, firstName } from '@/lib/utils';
import type { FormState } from './auth';

function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

const attachmentsSchema = z
  .string()
  .optional()
  .transform((s, ctx): Attachment[] => {
    if (!s) return [];
    try {
      const arr = JSON.parse(s);
      return z.array(z.object({ url: z.string().url().startsWith('http'), name: z.string().max(200) })).max(10).parse(arr);
    } catch {
      ctx.addIssue({ code: 'custom', message: 'Invalid attachments' });
      return z.NEVER;
    }
  });

/* ───────── Post a request ───────── */

const RequestSchema = z
  .object({
    title: z.string().trim().min(10, 'Give your request a clear title (10+ characters)').max(140),
    subjectId: z.string().uuid('Choose a subject'),
    level: z.enum(['school', 'plus2', 'bachelors', 'masters', 'phd', 'professional']),
    helpType: z.enum(['tutoring', 'explanation', 'proofreading', 'project_guidance', 'research', 'exam_prep', 'coding_help']),
    description: z.string().trim().min(40, 'Describe what you need in a bit more detail (40+ characters)').max(5000),
    budgetMin: z.coerce.number({ invalid_type_error: 'Enter a number' }).min(200, 'Minimum budget is Rs 200').max(500000),
    budgetMax: z.coerce.number({ invalid_type_error: 'Enter a number' }).min(200).max(500000),
    deadline: z.coerce.date({ invalid_type_error: 'Pick a deadline' }),
    attachments: attachmentsSchema,
    invite: z.string().uuid().optional().or(z.literal('')),
    integrity: z.literal('on', { errorMap: () => ({ message: 'Please confirm the academic integrity statement' }) }),
  })
  .refine((d) => d.budgetMax >= d.budgetMin, { path: ['budgetMax'], message: 'Max must be at least the minimum' })
  .refine((d) => d.deadline.getTime() > Date.now() + 1000 * 60 * 60 * 6, {
    path: ['deadline'],
    message: 'Deadline must be at least 6 hours from now',
  });

export async function createRequestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Please log in to post a request.' };
  if (user.role !== 'student') return { error: 'Helper accounts can’t post requests. Use a student account.' };

  const parsed = RequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), error: 'Please fix the highlighted fields.' };
  const d = parsed.data;

  const [req] = await db
    .insert(requests)
    .values({
      studentId: user.id,
      subjectId: d.subjectId,
      title: d.title,
      description: d.description,
      level: d.level,
      helpType: d.helpType,
      budgetMin: toPaisa(d.budgetMin),
      budgetMax: toPaisa(d.budgetMax),
      deadline: d.deadline,
      attachments: d.attachments,
    })
    .returning({ id: requests.id });

  if (d.invite) {
    const [helper] = await db.select({ id: users.id, status: users.helperStatus }).from(users).where(eq(users.id, d.invite));
    if (helper?.status === 'approved') {
      await notify(helper.id, {
        title: `${firstName(user.name)} invited you to send an offer`,
        body: d.title,
        href: `/requests/${req.id}`,
      });
    }
  }

  revalidatePath('/requests');
  redirect(`/requests/${req.id}?posted=1`);
}

export async function cancelRequestAction(requestId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Not signed in' };
  const [r] = await db.select().from(requests).where(eq(requests.id, requestId));
  if (!r || r.studentId !== user.id) return { error: 'Not found' };
  if (r.status !== 'open') return { error: 'Only open requests can be cancelled.' };
  await db.update(requests).set({ status: 'cancelled', updatedAt: new Date() }).where(eq(requests.id, requestId));
  await db.update(offers).set({ status: 'declined' }).where(and(eq(offers.requestId, requestId), eq(offers.status, 'pending')));
  revalidatePath(`/requests/${requestId}`);
  return { ok: true };
}

/* ───────── Offers ───────── */

const OfferSchema = z.object({
  requestId: z.string().uuid(),
  amount: z.coerce.number({ invalid_type_error: 'Enter your price' }).min(200, 'Minimum is Rs 200').max(500000),
  deliveryDays: z.coerce.number().int().min(1, 'At least 1 day').max(60),
  message: z
    .string()
    .trim()
    .min(40, 'Tell the student how you’ll help (40+ characters)')
    .max(2000),
});

export async function submitOfferAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Please log in.' };
  if (user.role !== 'helper' || user.helperStatus !== 'approved') {
    return { error: 'Only verified helpers can send offers. Complete your profile and get verified first.' };
  }
  const parsed = OfferSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const [r] = await db.select().from(requests).where(eq(requests.id, d.requestId));
  if (!r || r.status !== 'open') return { error: 'This request is no longer accepting offers.' };
  if (r.studentId === user.id) return { error: 'You can’t send an offer on your own request.' };

  const [existing] = await db
    .select({ id: offers.id, status: offers.status })
    .from(offers)
    .where(and(eq(offers.requestId, d.requestId), eq(offers.helperId, user.id)));

  if (existing) {
    // Update the existing offer (re-submitting after withdrawal is allowed)
    await db
      .update(offers)
      .set({ amount: toPaisa(d.amount), deliveryDays: d.deliveryDays, message: d.message, status: 'pending', createdAt: new Date() })
      .where(eq(offers.id, existing.id));
    if (existing.status === 'withdrawn') {
      await db.update(requests).set({ offerCount: sql`${requests.offerCount} + 1` }).where(eq(requests.id, r.id));
    }
  } else {
    await db.insert(offers).values({
      requestId: d.requestId,
      helperId: user.id,
      amount: toPaisa(d.amount),
      deliveryDays: d.deliveryDays,
      message: d.message,
    });
    await db.update(requests).set({ offerCount: sql`${requests.offerCount} + 1` }).where(eq(requests.id, r.id));
    await notify(r.studentId, {
      title: `New offer on “${r.title.slice(0, 60)}”`,
      body: `${user.name} offered ${formatPrice(toPaisa(d.amount))} with delivery in ${d.deliveryDays} day(s).`,
      href: `/requests/${r.id}#offers`,
    });
  }
  revalidatePath(`/requests/${r.id}`);
  return { ok: true, message: existing ? 'Your offer was updated.' : 'Offer sent! The student has been notified.' };
}

export async function withdrawOfferAction(offerId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Not signed in' };
  const [o] = await db.select().from(offers).where(eq(offers.id, offerId));
  if (!o || o.helperId !== user.id || o.status !== 'pending') return { error: 'Offer can’t be withdrawn.' };
  await db.update(offers).set({ status: 'withdrawn' }).where(eq(offers.id, offerId));
  await db.update(requests).set({ offerCount: sql`greatest(${requests.offerCount} - 1, 0)` }).where(eq(requests.id, o.requestId));
  revalidatePath(`/requests/${o.requestId}`);
  return { ok: true };
}

/* ───────── Hire: accept an offer → contract awaiting payment ───────── */

export async function hireOfferAction(offerId: string) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const [o] = await db.select().from(offers).where(eq(offers.id, offerId));
  if (!o) return { error: 'Offer not found' };
  const [r] = await db.select().from(requests).where(eq(requests.id, o.requestId));
  if (!r || r.studentId !== user.id) return { error: 'Not allowed' };

  // Already hired? Send them to the existing contract (idempotent).
  const [existing] = await db.select({ id: contracts.id }).from(contracts).where(eq(contracts.requestId, r.id));
  if (existing) redirect(`/dashboard/contracts/${existing.id}`);

  if (r.status !== 'open' || o.status !== 'pending') return { error: 'This offer is no longer available.' };

  const fee = serviceFeeFor(o.amount);
  const [c] = await db
    .insert(contracts)
    .values({
      number: contractNumber(),
      requestId: r.id,
      offerId: o.id,
      studentId: r.studentId,
      helperId: o.helperId,
      amount: o.amount,
      serviceFee: fee,
      total: o.amount + fee,
      dueAt: new Date(Date.now() + o.deliveryDays * 86_400_000),
    })
    .returning({ id: contracts.id });

  await db.update(offers).set({ status: 'accepted' }).where(eq(offers.id, o.id));
  await db
    .update(offers)
    .set({ status: 'declined' })
    .where(and(eq(offers.requestId, r.id), ne(offers.id, o.id), eq(offers.status, 'pending')));
  await db.update(requests).set({ status: 'hired', updatedAt: new Date() }).where(eq(requests.id, r.id));
  await db.insert(messages).values({
    contractId: c.id,
    kind: 'system',
    body: `${user.name} accepted the offer of ${formatPrice(o.amount)}. Work starts once payment is secured in escrow.`,
  });
  await notify(o.helperId, {
    title: 'You’ve been hired! 🎉',
    body: `Your offer on “${r.title.slice(0, 60)}” was accepted. You’ll be notified when payment is secured.`,
    href: `/dashboard/contracts/${c.id}`,
  });

  redirect(`/dashboard/contracts/${c.id}/pay`);
}
