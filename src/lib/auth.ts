import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { users, type User } from '@/lib/db/schema';

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fallback-dev-secret-change-me-please-32chars-min'
);
const USER_COOKIE = 'sb_session';
const ADMIN_COOKIE = 'sb_admin';
const MAX_AGE = 60 * 60 * 24 * 30;

const cookieOpts = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: MAX_AGE,
  path: '/',
};

/* ───────── Passwords ───────── */

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

/* ───────── User sessions ───────── */

export async function startSession(userId: string) {
  const token = await new SignJWT({ sub: userId, kind: 'user' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(SECRET);
  (await cookies()).set(USER_COOKIE, token, cookieOpts);
}

export async function endSession() {
  (await cookies()).delete(USER_COOKIE);
}

/** The signed-in user, or null. Deduplicated per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(USER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (payload.kind !== 'user' || typeof payload.sub !== 'string') return null;
    const [user] = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
    if (!user || user.isSuspended) return null;
    return user;
  } catch {
    return null;
  }
});

/** Server-side guard: redirects to /login (with a return path) when signed out. */
export async function requireUser(next = '/dashboard'): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/* ───────── Admin (separate, password-based like nepal-shop) ───────── */

export async function signInAdmin() {
  const token = await new SignJWT({ kind: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SECRET);
  (await cookies()).set(ADMIN_COOKIE, token, { ...cookieOpts, maxAge: 60 * 60 * 24 * 7 });
}

export async function signOutAdmin() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload.kind === 'admin';
  } catch {
    return false;
  }
}
