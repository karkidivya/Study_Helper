'use server';

import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { helperSubjects, inquiries, users } from '@/lib/db/schema';
import { getCurrentUser, hashPassword, verifyPassword } from '@/lib/auth';
import { toPaisa } from '@/lib/utils';
import type { FormState } from './auth';

function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

const ProfileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?977)?\s?9\d{9}$|^$/, 'Enter a valid Nepali mobile number (98XXXXXXXX)')
    .optional()
    .transform((v) => v || null),
  institution: optional(120),
  avatarUrl: z
    .string()
    .trim()
    .url('Enter a valid image URL')
    .startsWith('https://', 'Use an https:// link')
    .optional()
    .or(z.literal('').transform(() => null)),
});

const HelperSchema = z.object({
  headline: z.string().trim().min(10, 'Write a short headline (10+ characters)').max(100),
  bio: z.string().trim().min(80, 'Tell students about yourself (80+ characters)').max(3000),
  education: z.string().trim().min(5, 'Add your highest qualification').max(200),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  hourlyRate: z.coerce.number().min(200, 'Minimum Rs 200/hr').max(50000),
  languages: optional(120),
  subjectIds: z.array(z.string().uuid()).min(1, 'Choose at least one subject').max(8, 'Choose up to 8 subjects'),
});

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Please log in.' };

  const base = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!base.success) return { fieldErrors: fieldErrors(base.error), error: 'Please fix the highlighted fields.' };

  if (user.role === 'helper') {
    const raw = { ...Object.fromEntries(formData), subjectIds: formData.getAll('subjectIds') };
    const h = HelperSchema.safeParse(raw);
    if (!h.success) return { fieldErrors: fieldErrors(h.error), error: 'Please fix the highlighted fields.' };
    const submit = formData.get('intent') === 'submit';
    if (submit && !base.data.phone) return { fieldErrors: { phone: 'Add your eSewa/Khalti number for payouts' }, error: 'A payout number is required.' };

    await db
      .update(users)
      .set({
        ...base.data,
        headline: h.data.headline,
        bio: h.data.bio,
        education: h.data.education,
        yearsExperience: h.data.yearsExperience,
        hourlyRate: toPaisa(h.data.hourlyRate),
        languages: h.data.languages,
        // Submitting (or re-submitting after rejection) puts the profile in the review queue.
        ...(submit && user.helperStatus !== 'approved' ? { helperStatus: 'pending' as const } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
    await db.delete(helperSubjects).where(eq(helperSubjects.helperId, user.id));
    await db.insert(helperSubjects).values(h.data.subjectIds.map((subjectId) => ({ helperId: user.id, subjectId })));
    revalidatePath('/dashboard', 'layout');
    revalidatePath(`/experts/${user.id}`);
    return {
      ok: true,
      message: submit && user.helperStatus !== 'approved' ? 'Submitted for verification! We’ll review it within 24 hours.' : 'Profile saved.',
    };
  }

  await db.update(users).set({ ...base.data, updatedAt: new Date() }).where(eq(users.id, user.id));
  revalidatePath('/dashboard', 'layout');
  return { ok: true, message: 'Profile saved.' };
}

const PasswordSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    next: z.string().min(8, 'Use at least 8 characters').max(100),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { path: ['confirm'], message: 'Passwords don’t match' });

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: 'Please log in.' };
  const p = PasswordSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { fieldErrors: fieldErrors(p.error) };
  if (!(await verifyPassword(p.data.current, user.passwordHash))) return { fieldErrors: { current: 'Current password is incorrect' } };
  await db.update(users).set({ passwordHash: await hashPassword(p.data.next), updatedAt: new Date() }).where(eq(users.id, user.id));
  return { ok: true, message: 'Password updated.' };
}

const ContactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  email: z.string().trim().email('Enter a valid email'),
  topic: z.enum(['general', 'payment', 'dispute', 'helper', 'other']),
  message: z.string().trim().min(20, 'Tell us a little more (20+ characters)').max(3000),
  website: z.string().max(0).optional(), // honeypot
});

export async function contactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const p = ContactSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { fieldErrors: fieldErrors(p.error) };
  await db.insert(inquiries).values({ name: p.data.name, email: p.data.email, topic: p.data.topic, message: p.data.message });
  return { ok: true, message: 'Thanks! We’ll get back to you within one working day.' };
}
