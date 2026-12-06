import type { MetadataRoute } from 'next';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { solvedProblems, subjects, users } from '@/lib/db/schema';
import { APP_URL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = ['', '/solved', '/experts', '/subjects', '/pricing', '/how-it-works', '/careers', '/faq', '/contact', '/integrity', '/terms', '/privacy'].map((p) => ({
    url: `${APP_URL}${p}`,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1 : 0.7,
  }));
  const [subs, helpers, problems] = await Promise.all([
    db.select({ slug: subjects.slug }).from(subjects).where(eq(subjects.isActive, true)),
    db.select({ id: users.id, updatedAt: users.updatedAt }).from(users).where(eq(users.helperStatus, 'approved')),
    db.select({ slug: solvedProblems.slug, updatedAt: solvedProblems.updatedAt }).from(solvedProblems).where(eq(solvedProblems.isPublished, true)),
  ]);
  return [
    ...staticPages,
    ...subs.map((s) => ({ url: `${APP_URL}/subjects/${s.slug}`, priority: 0.8 })),
    ...helpers.map((h) => ({ url: `${APP_URL}/experts/${h.id}`, lastModified: h.updatedAt, priority: 0.6 })),
    ...problems.map((p) => ({ url: `${APP_URL}/solved/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 })),
  ];
}
