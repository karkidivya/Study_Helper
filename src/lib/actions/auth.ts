'use server';

import { z } from 'zod';
import { and, eq, like } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { demoLoginEnabled, endSession, getCurrentUser, safeNext, startSession } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { COUNTRIES, CURRENCY_CODES, type CurrencyCode } from '@/lib/constants';

export type FormState = { error?: string; fieldErrors?: Record<string, string>; ok?: boolean; message?: string } | undefined;

function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

/* Sign-in itself is Google-only: see /api/auth/google. */

const OnboardingSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  country: z.string().refine((c) => COUNTRIES.some((x) => x.name === c), 'Choose your country'),
  currency: z.enum(CURRENCY_CODES as [CurrencyCode, ...CurrencyCode[]]),
  institution: z.string().trim().max(120).optional().transform((v) => v || null),
  timezone: z.string().max(64).optional().transform((v) => v || null),
  terms: z.literal('on', { errorMap: () => ({ message: 'Please accept the terms and the Academic Integrity Policy' }) }),
});

/** First-sign-in step: where they study, which currency to quote in, and accepting the terms. */
export async function completeOnboardingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const parsed = OnboardingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), error: 'Please fix the highlighted fields.' };
  const d = parsed.data;
  const first = !user.termsAcceptedAt;

  await db
    .update(users)
    .set({
      name: d.name,
      country: d.country,
      currency: d.currency,
      institution: d.institution,
      timezone: d.timezone,
      termsAcceptedAt: user.termsAcceptedAt ?? new Date(),
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  if (first && user.role === 'student') {
    await notify(user.id, {
      title: 'Welcome aboard 👋',
      body: 'Tell us what you need help with and we’ll send you a quote — usually within a few hours.',
      href: '/post',
      email: false,
    });
  }
  redirect(safeNext(formData.get('next'), user.role === 'helper' ? '/dashboard/settings' : '/dashboard'));
}

/** Local/demo only: sign in to a seeded @demo.test account without Google. */
export async function demoLoginAction(formData: FormData) {
  if (!demoLoginEnabled()) redirect('/login');
  const email = String(formData.get('email') || '').toLowerCase();
  if (!email.endsWith('@demo.test')) redirect('/login');
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, email), like(users.email, '%@demo.test'), eq(users.isSuspended, false)))
    .limit(1);
  if (!user) redirect('/login?error=demo');
  await db.update(users).set({ lastSeenAt: new Date() }).where(eq(users.id, user.id));
  await startSession(user.id);
  redirect(safeNext(formData.get('next')));
}

export async function logoutAction() {
  await endSession();
  redirect('/');
}
