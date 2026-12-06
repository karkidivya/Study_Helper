'use server';

import { z } from 'zod';
import { eq, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { contracts, messages, requests, reviews, users, type Attachment, type Contract } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { MAX_REVISIONS } from '@/lib/constants';
import { firstName } from '@/lib/utils';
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
    if (isStudent) return { error: 'Only your tutor can mark work as delivered.' };
    if (!['active', 'revision'].includes(c.status)) return { error: 'You can deliver once the job is in progress.' };
    if (!body) return { error: 'Add a short note describing what you’re sharing.' };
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
    await notify(c.studentId, {
      title: 'Your tutor has shared their work 📬',
      body: 'Review it, then mark the job complete or ask for a follow-up.',
      href: path(c),
    });
  } else if (otherId) {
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
  if (note.trim().length < 10) return { error: 'Tell your tutor what to change or explain further (10+ characters).' };

  await db
    .update(contracts)
    .set({ status: 'revision', revisionCount: c.revisionCount + 1, updatedAt: new Date() })
    .where(eq(contracts.id, c.id));
  await db.insert(messages).values({ contractId: c.id, senderId: user.id, kind: 'message', body: `Follow-up requested: ${note.trim()}` });
  if (c.helperId) await notify(c.helperId, { title: 'Follow-up requested', body: note.trim().slice(0, 140), href: path(c) });
  revalidatePath(path(c));
  return { ok: true };
}

export async function approveDeliveryAction(contractId: string): Promise<Result> {
  const ctx = await loadForUser(contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { user, c, isStudent } = ctx;
  if (!isStudent || c.status !== 'delivered' || !c.helperId) return { error: 'Nothing to approve yet.' };

  const done = await db
    .update(contracts)
    .set({ status: 'completed', completedAt: new Date(), updatedAt: new Date() })
    .where(sql`${contracts.id} = ${c.id} and ${contracts.status} = 'delivered'`)
    .returning({ id: contracts.id });
  if (!done.length) return { error: 'Nothing to approve yet.' };
  await db.update(requests).set({ status: 'completed', updatedAt: new Date() }).where(eq(requests.id, c.requestId));
  await db.update(users).set({ completedCount: sql`${users.completedCount} + 1` }).where(eq(users.id, c.helperId));
  await db.insert(messages).values({ contractId: c.id, kind: 'system', body: `${user.name} marked this job as complete. Thank you both!` });
  await notify(c.helperId, {
    title: 'Job marked complete ✅',
    body: `${firstName(user.name)} is happy with your help. Great work!`,
    href: path(c),
  });
  revalidatePath(path(c));
  return { ok: true };
}

export async function openDisputeAction(contractId: string, reason: string): Promise<Result> {
  const ctx = await loadForUser(contractId);
  if ('error' in ctx) return { error: ctx.error };
  const { user, c } = ctx;
  if (!['awaiting_tutor', 'active', 'delivered', 'revision'].includes(c.status)) {
    return { error: 'Disputes can be opened on ongoing jobs.' };
  }
  if (reason.trim().length < 20) return { error: 'Please explain the problem (20+ characters).' };
  await db.update(contracts).set({ status: 'disputed', disputeReason: reason.trim(), updatedAt: new Date() }).where(eq(contracts.id, c.id));
  await db.insert(messages).values({
    contractId: c.id,
    kind: 'system',
    body: `${user.name} opened a dispute. Our support team will review this workspace and contact you within 24 hours.`,
  });
  const otherId = user.id === c.studentId ? c.helperId : c.studentId;
  if (otherId) await notify(otherId, { title: 'A dispute was opened', body: reason.trim().slice(0, 140), href: path(c) });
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
  if (!isStudent || c.status !== 'completed' || !c.helperId) return { error: 'You can review once the job is completed.' };
  const helperId = c.helperId;
  const [existing] = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.contractId, c.id));
  if (existing) return { error: 'You’ve already reviewed this job.' };

  await db.insert(reviews).values({
    contractId: c.id,
    studentId: c.studentId,
    helperId,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
  });
  // Recompute the denormalised rating from source of truth.
  await db
    .update(users)
    .set({
      ratingAvg: sql`(select coalesce(avg(rating), 0) from ${reviews} where helper_id = ${helperId})`,
      ratingCount: sql`(select count(*) from ${reviews} where helper_id = ${helperId})`,
    })
    .where(eq(users.id, helperId));
  await notify(helperId, { title: `You received a ${parsed.data.rating}★ review`, body: parsed.data.comment.slice(0, 140), href: `/experts/${helperId}` });
  revalidatePath(path(c));
  return { ok: true, message: 'Thanks for your review!' };
}
