'use server';

import { z } from 'zod';
import { eq, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { contracts, inquiries, messages, requests, subjects, users } from '@/lib/db/schema';
import { isAdmin, signInAdmin, signOutAdmin } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { slugify } from '@/lib/utils';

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

/* Helpers */
export async function setHelperStatus(formData: FormData) {
  await guard();
  const id = String(formData.get('id'));
  const status = z.enum(['approved', 'rejected']).parse(formData.get('status'));
  await db.update(users).set({ helperStatus: status, updatedAt: new Date() }).where(eq(users.id, id));
  await notify(id, status === 'approved'
    ? { title: 'You’re verified! 🎉', body: 'Your helper profile is live. Start sending offers on open requests.', href: '/requests' }
    : { title: 'Your helper profile needs changes', body: 'Please strengthen your bio and qualifications, then resubmit for verification.', href: '/dashboard/settings' });
  revalidatePath('/admin', 'layout');
}

export async function toggleSuspend(formData: FormData) {
  await guard();
  const id = String(formData.get('id'));
  await db.update(users).set({ isSuspended: sql`not ${users.isSuspended}` }).where(eq(users.id, id));
  revalidatePath('/admin/users');
}

/* Requests */
export async function adminCancelRequest(formData: FormData) {
  await guard();
  const id = String(formData.get('id'));
  const [r] = await db.select().from(requests).where(eq(requests.id, id));
  if (!r || r.status !== 'open') return;
  await db.update(requests).set({ status: 'cancelled', updatedAt: new Date() }).where(eq(requests.id, id));
  await notify(r.studentId, { title: 'Your request was removed', body: `“${r.title}” was removed for breaking our Academic Integrity Policy or terms.`, href: '/integrity' });
  revalidatePath('/admin/requests');
}

/* Contracts: disputes & payouts */
export async function resolveDispute(formData: FormData) {
  await guard();
  const id = String(formData.get('id'));
  const outcome = z.enum(['release', 'refund']).parse(formData.get('outcome'));
  const [c] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!c || c.status !== 'disputed') return;
  if (outcome === 'release') {
    await db.update(contracts).set({ status: 'completed', completedAt: new Date(), updatedAt: new Date() }).where(eq(contracts.id, id));
    await db.update(requests).set({ status: 'completed' }).where(eq(requests.id, c.requestId));
    await db.update(users).set({ completedCount: sql`${users.completedCount} + 1` }).where(eq(users.id, c.helperId));
  } else {
    await db
      .update(contracts)
      .set({ status: 'cancelled', paymentStatus: 'refunded', payoutStatus: 'refunded', updatedAt: new Date() })
      .where(eq(contracts.id, id));
    await db.update(requests).set({ status: 'cancelled' }).where(eq(requests.id, c.requestId));
  }
  const text = outcome === 'release'
    ? 'Dispute resolved: payment released to the helper.'
    : 'Dispute resolved: the student will be refunded in full.';
  await db.insert(messages).values({ contractId: c.id, kind: 'system', body: text });
  for (const uid of [c.studentId, c.helperId]) await notify(uid, { title: 'Dispute resolved', body: text, href: `/dashboard/contracts/${c.id}` });
  revalidatePath('/admin', 'layout');
}

export async function markPayoutReleased(formData: FormData) {
  await guard();
  const id = String(formData.get('id'));
  const [c] = await db.select().from(contracts).where(eq(contracts.id, id));
  if (!c || c.status !== 'completed' || c.payoutStatus !== 'held') return;
  await db.update(contracts).set({ payoutStatus: 'released', updatedAt: new Date() }).where(eq(contracts.id, id));
  await notify(c.helperId, { title: 'Payout sent 💸', body: `Your earnings for ${c.number} have been transferred.`, href: '/dashboard/earnings' });
  revalidatePath('/admin', 'layout');
}

/* Subjects */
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
