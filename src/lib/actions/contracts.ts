'use server';

import { z } from 'zod';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { contracts, messages, offers, requests, reviews, users, type Attachment, type Contract } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { initiateKhaltiPayment } from '@/lib/payments/khalti';
import { demoPaymentsEnabled, markContractPaid } from '@/lib/payments/escrow';
import { MAX_REVISIONS } from '@/lib/constants';
import { APP_URL, firstName } from '@/lib/utils';
import type { FormState } from './auth';

type Result = { ok?: boolean; error?: string };

async function loadForUser(contractId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Please log in.' } as const;
  const [c] = await db.select().from(contracts).where(eq(contracts.id, contractId));
  if (!c || (c.studentId !== user.id && c.helperId !== user.id)) return { error: 'Not found.' } as const;
  return { user, c, isStudent: c.studentId === user.id } as const;
}

const path = (c: Contract) => `/dashboard/contracts/${c.id}`;

function parseAttachments(raw: FormDataEntryValue | null): Attachment[] {
  if (typeof raw !== 'string' || !raw) return [];
  try {
    return z
      .array(z.object({ url: z.string().url().startsWith('http'), name: z.string().max(200) }))
      .max(10)
      .parse(JSON.parse(raw));
  } catch {
    return [];
  }
}

/* ───────── Payment ───────── */

export async function startPaymentAction(contractId: string, method: 'khalti' | 'esewa' | 'demo'): Promise<Result> {
  const ctx = await loadForUser(contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { user, c, isStudent } = ctx;
  if (!isStudent) return { error: 'Only the student can pay.' };
  if (c.paymentStatus === 'paid') redirect(path(c));
  if (c.status !== 'awaiting_payment') return { error: 'This contract is not awaiting payment.' };

  await db.update(contracts).set({ paymentMethod: method, updatedAt: new Date() }).where(eq(contracts.id, c.id));

  if (method === 'demo') {
    if (!demoPaymentsEnabled()) return { error: 'Demo payments are disabled.' };
    await markContractPaid(c.id, 'demo', `DEMO-${Date.now()}`);
    redirect(`${path(c)}?paid=1`);
  }

  if (method === 'esewa') {
    redirect(`${path(c)}/pay/esewa`);
  }

  // Khalti
  const [req] = await db.select({ title: requests.title }).from(requests).where(eq(requests.id, c.requestId));
  let paymentUrl: string;
  try {
    const res = await initiateKhaltiPayment({
      amount: c.total,
      purchaseOrderId: c.number,
      purchaseOrderName: (req?.title ?? 'Assignment help').slice(0, 60),
      customerName: user.name,
      customerEmail: user.email,
      customerPhone: user.phone || '9800000000',
      returnUrl: `${APP_URL}/api/payment/khalti/verify?contractId=${c.id}`,
      websiteUrl: APP_URL,
    });
    paymentUrl = res.payment_url;
  } catch (err) {
    console.error(err);
    return { error: 'Could not reach Khalti. Please try again or choose another method.' };
  }
  redirect(paymentUrl);
}

/** Unpaid contracts can be cancelled: the request reopens and other offers become available again. */
export async function cancelUnpaidAction(contractId: string): Promise<Result> {
  const ctx = await loadForUser(contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { c, isStudent } = ctx;
  if (!isStudent || c.status !== 'awaiting_payment' || c.paymentStatus === 'paid') {
    return { error: 'Only unpaid hires can be cancelled.' };
  }
  await db.delete(contracts).where(eq(contracts.id, c.id));
  await db.update(requests).set({ status: 'open', updatedAt: new Date() }).where(eq(requests.id, c.requestId));
  await db
    .update(offers)
    .set({ status: 'pending' })
    .where(and(eq(offers.requestId, c.requestId), inArray(offers.status, ['accepted', 'declined'])));
  await notify(c.helperId, {
    title: 'Hire cancelled before payment',
    body: 'The student cancelled before paying. Your offer is open again.',
    href: `/requests/${c.requestId}`,
  });
  redirect(`/requests/${c.requestId}`);
}

/* ───────── Workspace ───────── */

export async function sendMessageAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const contractId = String(formData.get('contractId') || '');
  const ctx = await loadForUser(contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { user, c, isStudent } = ctx;
  const body = String(formData.get('body') || '').trim();
  const attachments = parseAttachments(formData.get('attachments'));
  const deliver = formData.get('deliver') === '1';

  if (!body && !attachments.length) return { error: 'Write a message or attach a file.' };
  if (body.length > 5000) return { error: 'Message is too long.' };
  if (['cancelled', 'completed'].includes(c.status)) return { error: 'This workspace is closed.' };

  if (deliver) {
    if (isStudent) return { error: 'Only the helper can deliver.' };
    if (!['active', 'revision'].includes(c.status)) return { error: 'You can deliver once the job is in progress.' };
    if (!body) return { error: 'Add a short note describing what you’re delivering.' };
  }

  await db.insert(messages).values({
    contractId: c.id,
    senderId: user.id,
    kind: deliver ? 'delivery' : 'message',
    body: body || '(attachment)',
    attachments,
  });

  const otherId = isStudent ? c.helperId : c.studentId;
  if (deliver) {
    await db.update(contracts).set({ status: 'delivered', deliveredAt: new Date(), updatedAt: new Date() }).where(eq(contracts.id, c.id));
    await notify(otherId, {
      title: 'Your helper has delivered 📬',
      body: 'Review the delivery, then approve it or request a revision.',
      href: path(c),
    });
  } else {
    await notify(otherId, { title: `New message from ${firstName(user.name)}`, body: body.slice(0, 140), href: path(c), email: false });
  }
  revalidatePath(path(c));
  return { ok: true };
}

export async function requestRevisionAction(contractId: string, note: string): Promise<Result> {
  const ctx = await loadForUser(contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { user, c, isStudent } = ctx;
  if (!isStudent || c.status !== 'delivered') return { error: 'You can request a revision after a delivery.' };
  if (c.revisionCount >= MAX_REVISIONS) return { error: `You’ve used all ${MAX_REVISIONS} revisions. Approve or open a dispute.` };
  if (note.trim().length < 10) return { error: 'Tell the helper what to change (10+ characters).' };

  await db
    .update(contracts)
    .set({ status: 'revision', revisionCount: c.revisionCount + 1, updatedAt: new Date() })
    .where(eq(contracts.id, c.id));
  await db.insert(messages).values({ contractId: c.id, senderId: user.id, kind: 'message', body: `Revision requested: ${note.trim()}` });
  await notify(c.helperId, { title: 'Revision requested', body: note.trim().slice(0, 140), href: path(c) });
  revalidatePath(path(c));
  return { ok: true };
}

export async function approveDeliveryAction(contractId: string): Promise<Result> {
  const ctx = await loadForUser(contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { user, c, isStudent } = ctx;
  if (!isStudent || c.status !== 'delivered') return { error: 'Nothing to approve yet.' };

  await db.update(contracts).set({ status: 'completed', completedAt: new Date(), updatedAt: new Date() }).where(eq(contracts.id, c.id));
  await db.update(requests).set({ status: 'completed', updatedAt: new Date() }).where(eq(requests.id, c.requestId));
  await db.update(users).set({ completedCount: sql`${users.completedCount} + 1` }).where(eq(users.id, c.helperId));
  await db.insert(messages).values({
    contractId: c.id,
    kind: 'system',
    body: `${user.name} approved the delivery. Payment is being released to the helper.`,
  });
  await notify(c.helperId, {
    title: 'Delivery approved — payment released ✅',
    body: 'Great work! The payout will reach you within 2 working days.',
    href: '/dashboard/earnings',
  });
  revalidatePath(path(c));
  return { ok: true };
}

export async function openDisputeAction(contractId: string, reason: string): Promise<Result> {
  const ctx = await loadForUser(contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { user, c } = ctx;
  if (!['active', 'delivered', 'revision'].includes(c.status) || c.paymentStatus !== 'paid') {
    return { error: 'Disputes can be opened on paid, ongoing jobs.' };
  }
  if (reason.trim().length < 20) return { error: 'Please explain the problem (20+ characters).' };
  await db.update(contracts).set({ status: 'disputed', disputeReason: reason.trim(), updatedAt: new Date() }).where(eq(contracts.id, c.id));
  await db.insert(messages).values({
    contractId: c.id,
    kind: 'system',
    body: `${user.name} opened a dispute. Our support team will review this workspace and contact both of you within 24 hours.`,
  });
  await notify(user.id === c.studentId ? c.helperId : c.studentId, { title: 'A dispute was opened', body: reason.trim().slice(0, 140), href: path(c) });
  revalidatePath(path(c));
  return { ok: true };
}

const ReviewSchema = z.object({
  contractId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, 'Choose a rating').max(5),
  comment: z.string().trim().min(10, 'Write at least a sentence (10+ characters)').max(1500),
});

export async function leaveReviewAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = ReviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
    return { fieldErrors: fe };
  }
  const ctx = await loadForUser(parsed.data.contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { c, isStudent } = ctx;
  if (!isStudent || c.status !== 'completed') return { error: 'You can review once the job is completed.' };
  const [existing] = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.contractId, c.id));
  if (existing) return { error: 'You’ve already reviewed this job.' };

  await db.insert(reviews).values({
    contractId: c.id,
    studentId: c.studentId,
    helperId: c.helperId,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
  });
  // Recompute the denormalised rating from source of truth.
  await db
    .update(users)
    .set({
      ratingAvg: sql`(select coalesce(avg(rating), 0) from ${reviews} where helper_id = ${c.helperId})`,
      ratingCount: sql`(select count(*) from ${reviews} where helper_id = ${c.helperId})`,
    })
    .where(eq(users.id, c.helperId));
  await notify(c.helperId, { title: `You received a ${parsed.data.rating}★ review`, body: parsed.data.comment.slice(0, 140), href: `/experts/${c.helperId}` });
  revalidatePath(path(c));
  return { ok: true, message: 'Thanks for your review!' };
}
