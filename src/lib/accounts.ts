import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { users, type User } from '@/lib/db/schema';
import type { GoogleProfile } from '@/lib/google';

/**
 * Finds or creates the account for a verified Google identity.
 *  1. Known Google account → that user.
 *  2. Existing account with the same email and no Google link yet (e.g. a tutor
 *     an admin added by email) → link it.
 *  3. Otherwise → a new student account (onboarding still to do).
 */
export async function findOrCreateGoogleUser(g: GoogleProfile): Promise<{ user: User } | { error: 'conflict' }> {
  const [byGoogle] = await db.select().from(users).where(eq(users.googleId, g.sub)).limit(1);
  if (byGoogle) return { user: byGoogle };

  const [byEmail] = await db.select().from(users).where(eq(users.email, g.email)).limit(1);
  if (byEmail) {
    if (byEmail.googleId && byEmail.googleId !== g.sub) return { error: 'conflict' };
    const [linked] = await db
      .update(users)
      .set({ googleId: g.sub, avatarUrl: byEmail.avatarUrl ?? g.picture, updatedAt: new Date() })
      .where(eq(users.id, byEmail.id))
      .returning();
    return { user: linked };
  }

  const [created] = await db
    .insert(users)
    .values({ name: g.name, email: g.email, googleId: g.sub, avatarUrl: g.picture, role: 'student' })
    .onConflictDoNothing()
    .returning();
  if (created) return { user: created };
  // Lost a race with a parallel sign-in for the same account.
  const [again] = await db.select().from(users).where(eq(users.googleId, g.sub)).limit(1);
  return again ? { user: again } : { error: 'conflict' };
}
