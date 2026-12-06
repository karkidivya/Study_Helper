import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { startSession, takeOAuthState } from '@/lib/auth';
import { findOrCreateGoogleUser } from '@/lib/accounts';
import { exchangeGoogleCode } from '@/lib/google';
import { APP_URL } from '@/lib/utils';

const fail = (reason: string) => NextResponse.redirect(`${APP_URL}/login?error=${reason}`);

/** Google redirects here with ?code&state. Never trust the query: verify state, then the ID token. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const saved = await takeOAuthState();
  if (sp.get('error')) return fail('cancelled'); // e.g. the user closed the consent screen
  const code = sp.get('code');
  if (!saved || !code || sp.get('state') !== saved.state) return fail('expired');

  let profile;
  try {
    profile = await exchangeGoogleCode(code, saved.verifier, saved.nonce);
  } catch (err) {
    console.error('Google sign-in failed', err);
    return fail('google');
  }

  const result = await findOrCreateGoogleUser(profile);
  if ('error' in result) return fail('conflict');
  const { user } = result;
  if (user.isSuspended) return fail('suspended');

  await db.update(users).set({ lastSeenAt: new Date() }).where(eq(users.id, user.id));
  await startSession(user.id);
  const dest = user.termsAcceptedAt ? saved.next : `/welcome?next=${encodeURIComponent(saved.next)}`;
  return NextResponse.redirect(`${APP_URL}${dest}`);
}
