'use server';

import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { endSession, hashPassword, startSession, verifyPassword } from '@/lib/auth';
import { notify } from '@/lib/notify';

export type FormState = { error?: string; fieldErrors?: Record<string, string>; ok?: boolean; message?: string } | undefined;

/** Only allow same-site relative redirects. */
function safeNext(next: FormDataEntryValue | null, fallback: string) {
  const s = typeof next === 'string' ? next : '';
  return s.startsWith('/') && !s.startsWith('//') ? s : fallback;
}

function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

const SignupSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').max(100),
  role: z.enum(['student', 'helper']),
  terms: z.literal('on', { errorMap: () => ({ message: 'Please accept the terms and integrity policy' }) }),
});

export async function signupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = SignupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { name, email, password, role } = parsed.data;

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { fieldErrors: { email: 'An account with this email already exists. Try logging in.' } };

  const [user] = await db
    .insert(users)
    .values({ name, email, role, passwordHash: await hashPassword(password) })
    .returning({ id: users.id });
  await startSession(user.id);

  if (role === 'helper') {
    await notify(user.id, {
      title: 'Welcome! Complete your helper profile',
      body: 'Add your subjects, education and rate, then submit your profile for verification to start sending offers.',
      href: '/dashboard/settings',
      email: false,
    });
    redirect('/dashboard/settings?welcome=1');
  }
  await notify(user.id, {
    title: 'Welcome aboard 👋',
    body: 'Post your first request — it’s free, and verified experts will send you offers.',
    href: '/post',
    email: false,
  });
  redirect(safeNext(formData.get('next'), '/dashboard'));
}

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: 'That email and password combination is not right.' };
  }
  if (user.isSuspended) return { error: 'This account has been suspended. Please contact support.' };
  await db.update(users).set({ lastSeenAt: new Date() }).where(eq(users.id, user.id));
  await startSession(user.id);
  redirect(safeNext(formData.get('next'), '/dashboard'));
}

export async function logoutAction() {
  await endSession();
  redirect('/');
}
