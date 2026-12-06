import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { eq } from 'drizzle-orm';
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

/** Only allow same-site relative redirects. */
export function safeNext(next: unknown, fallback = '/dashboard') {
  const s = typeof next === 'string' ? next : '';
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : fallback;
}

/* ───────── Google sign-in: short-lived OAuth state cookie ───────── */

const OAUTH_COOKIE = 'sb_oauth';
type OAuthState = { state: string; verifier: string; nonce: string; next: string };

export async function setOAuthState(s: OAuthState) {
  const token = await new SignJWT({ ...s, kind: 'oauth' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(SECRET);
  (await cookies()).set(OAUTH_COOKIE, token, { ...cookieOpts, maxAge: 600 });
}

/** Reads and clears the OAuth state cookie. */
export async function takeOAuthState(): Promise<OAuthState | null> {
  const jar = await cookies();
  const token = jar.get(OAUTH_COOKIE)?.value;
  jar.delete(OAUTH_COOKIE);
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (payload.kind !== 'oauth') return null;
    const { state, verifier, nonce, next } = payload as unknown as OAuthState;
    return { state, verifier, nonce, next };
  } catch {
    return null;
  }
}

/**
 * One-click sign-in to the seeded @demo.test accounts, for local development
 * and demos without Google keys. Never on in production unless AUTH_DEMO=true.
 */
export function demoLoginEnabled() {
  return process.env.AUTH_DEMO === 'true' || process.env.NODE_ENV !== 'production';
}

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

/**
 * Server-side guard: redirects to /login (with a return path) when signed out,
 * and to /welcome until the user has finished onboarding.
 */
export async function requireUser(next = '/dashboard'): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!user.termsAcceptedAt) redirect(`/welcome?next=${encodeURIComponent(next)}`);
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
