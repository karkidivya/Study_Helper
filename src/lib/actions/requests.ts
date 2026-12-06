'use server';

import { z } from 'zod';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { quotes, requests, users, type Attachment } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { acceptQuote } from '@/lib/engagements';
import { CURRENCY_CODES, HELP_TYPES, MAX_COUNTERS, MAX_PRICE, MIN_PRICE, NEGOTIATING, type CurrencyCode, type HelpType } from '@/lib/constants';
import { formatPrice, toMinor } from '@/lib/utils';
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

const price = z.coerce.number({ invalid_type_error: 'Enter a number' });

/* ───────── Submit a request for a quote ───────── */

const RequestSchema = z
  .object({
    title: z.string().trim().min(10, 'Give your request a clear title (10+ characters)').max(140),
    subjectId: z.string({ required_error: 'Choose a subject' }).uuid('Choose a subject'),
    level: z.enum(['high_school', 'undergraduate', 'postgraduate', 'phd', 'professional']),
    helpType: z.enum(Object.keys(HELP_TYPES) as [HelpType, ...HelpType[]], { errorMap: () => ({ message: 'Choose the type of assignment' }) }),
    description: z.string().trim().min(40, 'Describe what you need in a bit more detail (40+ characters)').max(5000),
    currency: z.enum(CURRENCY_CODES as [CurrencyCode, ...CurrencyCode[]]),
    offer: price.positive('Enter what you’d like to offer'),
    deadline: z.coerce.date({ invalid_type_error: 'Pick a deadline' }),
    attachments: attachmentsSchema,
    preferredHelperId: z.string().uuid().optional().or(z.literal('')),
    integrity: z.literal('on', { errorMap: () => ({ message: 'Please confirm the academic integrity statement' }) }),
  })
  .refine((d) => d.offer >= MIN_PRICE[d.currency], {
    path: ['offer'],
    message: 'That’s below our minimum, so we can’t accept it',
  })
  .refine((d) => d.offer <= MAX_PRICE[d.currency], { path: ['offer'], message: 'That’s above our maximum' })
  .refine((d) => d.deadline.getTime() > Date.now() + 1000 * 60 * 60 * 12, {
    path: ['deadline'],
    message: 'Deadline must be at least 12 hours from now',
  });

export async function createRequestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Please log in to submit a request.' };
  if (user.role !== 'student') return { error: 'Tutor accounts can’t submit requests. Use a student account.' };

  const parsed = RequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), error: 'Please fix the highlighted fields.' };
  const d = parsed.data;

  let preferredHelperId: string | null = null;
  if (d.preferredHelperId) {
    const [h] = await db.select({ id: users.id, status: users.helperStatus }).from(users).where(eq(users.id, d.preferredHelperId));
    if (h?.status === 'approved') preferredHelperId = h.id;
  }

  const [req] = await db
    .insert(requests)
    .values({
      studentId: user.id,
      subjectId: d.subjectId,
      preferredHelperId,
      title: d.title,
      description: d.description,
      level: d.level,
      helpType: d.helpType,
      currency: d.currency,
      offerAmount: toMinor(d.offer),
      deadline: d.deadline,
      attachments: d.attachments,
    })
    .returning({ id: requests.id });

  // The student's offer opens the negotiation: the team accepts it or replies with a quote.
  await db.insert(quotes).values({
    requestId: req.id,
    author: 'student',
    amount: toMinor(d.offer),
    turnaroundDays: Math.max(1, Math.floor((d.deadline.getTime() - Date.now()) / 86_400_000)),
    note: null,
  });

  // Remember the currency they quote in.
  if (user.currency !== d.currency) await db.update(users).set({ currency: d.currency }).where(eq(users.id, user.id));

  revalidatePath('/dashboard/requests');
  redirect(`/dashboard/requests/${req.id}?posted=1`);
}

/** Loads a request owned by the signed-in student. */
async function ownRequest(requestId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Please log in.' } as const;
  const [r] = await db.select().from(requests).where(eq(requests.id, requestId));
  if (!r || r.studentId !== user.id) return { error: 'Request not found.' } as const;
  return { user, r } as const;
}

export async function cancelRequestAction(requestId: string) {
  const ctx = await ownRequest(requestId);
  if ('error' in ctx) return { error: ctx.error };
  const { r } = ctx;
  if (!NEGOTIATING.includes(r.status)) return { error: 'Only requests that are still being priced can be cancelled.' };
  await db
    .update(requests)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(and(eq(requests.id, r.id), inArray(requests.status, NEGOTIATING)));
  await db
    .update(quotes)
    .set({ status: 'rejected', respondedAt: new Date() })
    .where(and(eq(quotes.requestId, r.id), eq(quotes.status, 'pending')));
  revalidatePath(`/dashboard/requests/${r.id}`);
  return { ok: true };
}

/* ───────── Negotiation ───────── */

/** Student accepts the team's current quote → the engagement starts. */
export async function acceptQuoteAction(quoteId: string) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const [q] = await db.select().from(quotes).where(eq(quotes.id, quoteId));
  if (!q) return { error: 'Quote not found.' };
  const [r] = await db.select().from(requests).where(eq(requests.id, q.requestId));
  if (!r || r.studentId !== user.id) return { error: 'Not allowed.' };
  if (q.author !== 'team' || q.status !== 'pending' || r.status !== 'quoted') {
    return { error: 'This quote is no longer open. Refresh to see the latest.' };
  }
  const contractId = await acceptQuote(q, r, 'student');
  if (!contractId) return { error: 'This quote is no longer open. Refresh to see the latest.' };
  revalidatePath('/dashboard', 'layout');
  redirect(`/dashboard/contracts/${contractId}?agreed=1`);
}

const CounterSchema = z.object({
  requestId: z.string().uuid(),
  amount: price,
  note: z.string().trim().max(1000).optional().transform((v) => v || null),
});

/** Student replies to the team's quote with their own price. */
export async function counterOfferAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = CounterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const ctx = await ownRequest(d.requestId);
  if ('error' in ctx) return { error: ctx.error };
  const { r } = ctx;

  if (r.status !== 'quoted') return { error: 'You can make a counter-offer once you have a quote from us.' };
  if (r.counterCount >= MAX_COUNTERS) return { error: `You’ve used all ${MAX_COUNTERS} counter-offers. Accept the quote or contact us.` };
  if (d.amount > MAX_PRICE[r.currency]) return { fieldErrors: { amount: 'That’s above our maximum' } };
  if (d.amount < MIN_PRICE[r.currency]) return { fieldErrors: { amount: `Our minimum is ${formatPrice(toMinor(MIN_PRICE[r.currency]), r.currency)}` } };

  const [current] = await db
    .select()
    .from(quotes)
    .where(and(eq(quotes.requestId, r.id), eq(quotes.status, 'pending'), eq(quotes.author, 'team')));
  if (!current) return { error: 'There’s no open quote to respond to. Refresh to see the latest.' };
  if (toMinor(d.amount) >= current.amount) return { fieldErrors: { amount: 'A counter-offer should be lower than our quote — or just accept it.' } };

  // Claim the open quote first so two submissions can't both count.
  const closed = await db
    .update(quotes)
    .set({ status: 'countered', respondedAt: new Date() })
    .where(and(eq(quotes.id, current.id), eq(quotes.status, 'pending')))
    .returning({ id: quotes.id });
  if (!closed.length) return { error: 'This quote just changed. Refresh to see the latest.' };

  await db.insert(quotes).values({
    requestId: r.id,
    author: 'student',
    amount: toMinor(d.amount),
    turnaroundDays: current.turnaroundDays,
    note: d.note,
  });
  await db
    .update(requests)
    .set({ status: 'countered', counterCount: sql`${requests.counterCount} + 1`, updatedAt: new Date() })
    .where(eq(requests.id, r.id));

  revalidatePath(`/dashboard/requests/${r.id}`);
  return { ok: true, message: 'Counter-offer sent. We usually reply within a few hours.' };
}
