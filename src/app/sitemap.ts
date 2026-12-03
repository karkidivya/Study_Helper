import type { MetadataRoute } from 'next';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { requests, subjects, users } from '@/lib/db/schema';
import { APP_URL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = ['', '/experts', '/requests', '/subjects', '/how-it-works', '/become-a-helper', '/faq', '/contact', '/integrity', '/terms', '/privacy'].map((p) => ({
    url: `${APP_URL}${p}`,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1 : 0.7,
  }));
  const [subs, helpers, open] = await Promise.all([
    db.select({ slug: subjects.slug }).from(subjects).where(eq(subjects.isActive, true)),
    db.select({ id: users.id, updatedAt: users.updatedAt }).from(users).where(eq(users.helperStatus, 'approved')),
    db.select({ id: requests.id, updatedAt: requests.updatedAt }).from(requests).where(eq(requests.status, 'open')),
  ]);
  return [
    ...staticPages,
    ...subs.map((s) => ({ url: `${APP_URL}/subjects/${s.slug}`, priority: 0.8 })),
    ...helpers.map((h) => ({ url: `${APP_URL}/experts/${h.id}`, lastModified: h.updatedAt, priority: 0.6 })),
    ...open.map((r) => ({ url: `${APP_URL}/requests/${r.id}`, lastModified: r.updatedAt, priority: 0.5 })),
  ];
}
